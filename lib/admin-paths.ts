// 어드민 로그인 경로, /admin처럼 짐작하기 쉬운 주소를 피하려고 일부러 난독화한 경로를 씀
// 대시보드는 그 하위(app/gatekeeper-7f3k9/panel)에 있고 /admin 라우트는 아예 없음
export const ADMIN_LOGIN_PATH = '/gatekeeper-7f3k9';
export const ADMIN_PANEL_PATH = `${ADMIN_LOGIN_PATH}/panel`;
