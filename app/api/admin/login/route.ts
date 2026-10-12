import { prisma } from '@/lib/prisma';
import { NextResponse, NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { checkRateLimit, resetRateLimit } from '@/lib/rate-limit';
export async function POST(request: NextRequest) {
    const body = await request.json().catch(() => null);
    const { loginId, password } = (body ?? {}) as Record<string, unknown>;
    if (typeof loginId !== 'string' || typeof password !== 'string') {
        return NextResponse.json({ message: 'Invalid request' }, { status: 400 });
    }
    // IP가 아니라 계정 기준으로 제한 IP를 바꿔가며 한 계정을 노리는 경우도 막힘
    // 걸린 계정은 마스터가 Account Setting에서 풀 수 있음 (accounts/[id]/unlock)
    if (!checkRateLimit(`admin_login_account:${loginId}`, 10, 15 * 60 * 1000)) {
        return NextResponse.json({ message: 'Too many login attempts. Please try again later.' }, { status: 429 });
    }
    const login = await prisma.admin.findUnique({
        where: { loginId },
    });
    // 계정이 없을 때와 비밀번호가 틀릴 때 같은 응답을 줘서 로그인 ID가 있는지 알 수 없게 함
    if (!login || !(await bcrypt.compare(password, login.password))) {
        return NextResponse.json({ message: 'Invalid ID or password' }, { status: 401 });
    }
    // 비밀번호 확인 뒤에 검사해야, 비밀번호를 모르는 사람에게 계정 비활성 여부가 드러나지 않음
    if (!login.isActive) {
        return NextResponse.json({ message: 'Account is deactivated' }, { status: 403 });
    }
    // 성공한 로그인까지 시도 횟수에 쌓이면 정상 사용 중에도 15분에 10번 로그인하면 막혀서 초기화
    resetRateLimit(`admin_login_account:${loginId}`);
    const secret = new TextEncoder().encode(process.env.ADMIN_JWT_SECRET!);
    const token = await new SignJWT({
        id: login.id,
        loginId: login.loginId,
        role: login.role,
    })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('2h')
        .sign(secret);
    const response = NextResponse.json({ ok: true });
    response.cookies.set('admin_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 60 * 60 * 2,
        path: '/',
    });
    return response;
}
