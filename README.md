# hypewedding.kr

Next.js (App Router) + Prisma + PostgreSQL 기반 HYPE WEDDING / HYPE SNAP 웹사이트와 어드민

## 실행

```bash
npm install
npm run dev        # http://localhost:3000
npm run test       # vitest
npx tsc --noEmit   # 타입 체크
npm run lint       # eslint
```

`.env`가 필요합니다. 운영 값은 서버 `/root/hypepig/.env`에 있고, 변수 목록과 로컬 DB 준비 방법은 `docs/HANDOFF.md`에 있습니다.

## 문서

서버 구성, 배포, 운영, 계정, 알려진 이슈는 `docs/HANDOFF.md`를 보세요.
