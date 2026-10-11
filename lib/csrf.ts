import type { NextRequest } from 'next/server';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
// 세션 쿠키(SameSite=lax)만으로는 최상위 이동 요청의 CSRF를 다 막지 못해서,
// 상태를 바꾸는 요청은 Origin(없으면 Referer)이 이 서버인지 한 번 더 확인 (proxy.ts에서 호출)
// 둘 다 없는 요청은 막음, 헤더를 빼는 것만으로 우회되지 않게
export function isSameOriginRequest(request: NextRequest): boolean {
    if (SAFE_METHODS.has(request.method))
        return true;
    const host = request.headers.get('host');
    const origin = request.headers.get('origin');
    if (origin) {
        try {
            return new URL(origin).host === host;
        }
        catch {
            return false;
        }
    }
    const referer = request.headers.get('referer');
    if (referer) {
        try {
            return new URL(referer).host === host;
        }
        catch {
            return false;
        }
    }
    return false;
}
