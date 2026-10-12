// 온보딩(추가 정보 입력)을 안 끝낸 회원이 글을 쓰려 할 때 API가 돌려주는 코드, 화면은 이걸 보고 /onboarding으로 보냄
// 온보딩을 안 끝낸 구글 회원은 1시간 뒤 정리 크론(scripts/cleanup-incomplete-signups.ts)이 지우는데,
// 그 전에 리뷰나 댓글을 쓰면 계정만 사라지고 글은 주인 없이 남아서 본인도 수정, 삭제를 못 하게 됨
export const ONBOARDING_REQUIRED = 'ONBOARDING_REQUIRED';
export const ONBOARDING_REQUIRED_MESSAGE = 'Please complete your profile before posting.';
