import NextAuth from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';
import { authConfig } from '@/auth.config';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    ...(authConfig.providers ?? []),
    Credentials({
      async authorize(credentials, request) {
        const { email: rawEmail, password } = credentials as {
          email: string;
          password: string;
        };
        // 가입 시 이메일을 trim+소문자로 저장하므로 조회도 같은 형태로 맞춰야 함
        if (typeof rawEmail !== 'string' || typeof password !== 'string') return null;
        const email = rawEmail.trim().toLowerCase();

        // 계정+IP 둘 다 제한 특정 계정 노리는 것과, 한 IP로 여러 계정 돌려 찍는 것 둘 다 방어.
        // 시간 지나면 자동 해제되는 방식이라 별도 잠금 해제 절차가 필요 없음.
        const ip = getClientIp(request as Request);
        const emailOk = checkRateLimit(
          `credentials_login:${email}`,
          10,
          15 * 60 * 1000,
        );
        const ipOk = checkRateLimit(
          `credentials_login_ip:${ip}`,
          20,
          15 * 60 * 1000,
        );
        if (!emailOk || !ipOk) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.password) return null;

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) return null;

        // 매거진과 리뷰 관리용 master 회원(minju@admin.com 등)은 prisma/seed.ts로 DB에 바로 만들어서
        // emailVerified가 비어 있음, 이 계정들까지 막히지 않게 예외 처리
        if (!user.emailVerified && user.role !== 'master') {
          throw new Error('EmailNotVerified');
        }

        return user;
      },
    }),
  ],
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7 }, // 7일
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, account, profile, trigger }) {
      // 로그인 시 토큰에 id, isOnboarded 저장
      if (user) {
        token.id = user.id as string;
        token.isOnboarded = (user as { isOnboarded: boolean }).isOnboarded;
        token.role = (user as { role: string }).role;
        token.image = user.image;
        token.name = user.name;
        token.roleCheckedAt = Date.now();
      }
      // 구글 로그인 시 프로필 이미지 저장
      if (account?.provider === 'google' && profile) {
        const picture = (profile as { picture?: string }).picture ?? null;
        token.image = picture;
        if (picture && token.id) {
          await prisma.user.update({
            where: { id: token.id as string },
            data: { image: picture },
          });
        }
      }
      if (trigger === 'update') {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { isOnboarded: true },
        });
        token.isOnboarded = dbUser?.isOnboarded ?? false;
      }
      // 매 요청마다 role이 로그인 시점 이후로 바뀌었는지 확인 (권한 변경/회수를 즉시 반영)
      if (!user && token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { role: true, updatedAt: true },
        });
        if (!dbUser) {
          // 계정이 삭제됨 세션 무효화
          return null;
        }
        const checkedAt = (token.roleCheckedAt as number | undefined) ?? 0;
        if (dbUser.updatedAt.getTime() > checkedAt) {
          token.role = dbUser.role;
          token.roleCheckedAt = Date.now();
        }
      }
      return token;
    },
    async session({ session, token }) {
      // 토큰 → 세션으로 전달
      session.user.id = token.id as string;
      session.user.isOnboarded = token.isOnboarded as boolean;
      session.user.role = token.role as string;
      session.user.image = (token.image as string) ?? null;
      return session;
    },
  },
});
