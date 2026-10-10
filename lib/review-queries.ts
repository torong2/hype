// 리뷰 작성/수정 API와 목록 필터가 같은 목록을 써야 지역이 추가될 때 한쪽만 막히는 일이 없음
export const REVIEW_LOCATIONS = new Set(['jeju', 'seoul', 'gyeongju', 'busan']);

export function stripPassword<T extends { password: unknown }>(
    review: T,
): Omit<T, 'password'> {
    const { password: _password, ...rest } = review;
    return rest;
}
