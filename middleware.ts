import { proxy } from './proxy';
import type { NextRequest } from 'next/server';

// 실제 로직은 proxy.ts에 있음, matcher는 이 파일에 있어야 Next.js가 미들웨어로 인식함
// matcher에 없는 경로는 proxy.ts를 아예 거치지 않으니 보호할 경로를 추가하면 여기도 같이 추가
export async function middleware(request: NextRequest) {
  return proxy(request);
}

export const config = {
  matcher: ['/onboarding', '/gatekeeper-7f3k9/panel/:path*', '/api/:path*'],
};
