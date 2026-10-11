type SessionLike = {
    user?: {
        role?: string | null;
    } | null;
} | null;
// 여기서 master는 회원(User) 테이블의 role, 어드민 대시보드 계정(Admin 테이블)과는 별개
// 매거진 작성과 리뷰 관리 권한에 쓰이고 계정은 prisma/seed.ts의 MAGAZINE_MASTERS로 만들어짐
export function isMagazineMaster(session: SessionLike): boolean {
    return session?.user?.role === 'master';
}
