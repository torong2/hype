import bcrypt from 'bcryptjs';
// 리뷰와 댓글 수정/삭제 권한 공용 확인
// master 회원은 전부 허용, 회원 글은 작성자 본인만, 비회원 글은 작성 때 넣은 비밀번호로 확인
export async function canModifyReview(owned: {
    userId: string | null;
    password: string | null;
}, session: {
    user?: {
        id?: string | null;
        role?: string | null;
    };
} | null, password: unknown): Promise<boolean> {
    if (session?.user?.role === 'master')
        return true;
    if (owned.userId) {
        return owned.userId === session?.user?.id;
    }
    if (typeof password !== 'string' || !owned.password)
        return false;
    return bcrypt.compare(password, owned.password);
}
