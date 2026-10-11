// 카운트를 프로세스 메모리(Map)에 저장함
// 서버가 PM2 프로세스 1개(fork 모드)라 이걸로 충분하지만, 배포나 재시작하면 카운트가 전부 초기화되고
// 프로세스를 여러 개로 늘리면 각자 따로 세서 제한이 느슨해짐 (그때는 Redis 같은 공유 저장소가 필요)
interface Entry {
    count: number;
    resetAt: number;
}
const store = new Map<string, Entry>();
let lastCleanup = Date.now();
function cleanup() {
    const now = Date.now();
    if (now - lastCleanup < 5 * 60 * 1000)
        return;
    lastCleanup = now;
    for (const [k, e] of store) {
        if (now > e.resetAt)
            store.delete(k);
    }
}
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
    cleanup();
    const now = Date.now();
    const entry = store.get(key);
    if (!entry || now > entry.resetAt) {
        store.set(key, { count: 1, resetAt: now + windowMs });
        return true;
    }
    if (entry.count >= limit)
        return false;
    entry.count++;
    return true;
}
export function resetRateLimit(key: string): void {
    store.delete(key);
}
export function peekRateLimitLocked(key: string, limit: number): boolean {
    const entry = store.get(key);
    if (!entry || Date.now() > entry.resetAt)
        return false;
    return entry.count >= limit;
}
// nginx가 X-Real-IP를 접속한 실제 주소($remote_addr)로 덮어써서 넘겨주므로 이 값을 먼저 씀
export function getClientIp(request: Request): string {
    return (request.headers.get('x-real-ip') ??
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        'unknown');
}
