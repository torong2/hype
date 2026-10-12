# hypewedding.kr 인수인계 문서

작성일: 2026-09-12 (최종 업데이트: 2026-10-12)

> 급한대로 AI 토대로 작성했습니다.

> 파일은 노드 모듈, .next 뺐습니다.

## 목차

1. 한눈에 보기
2. 로컬 개발
3. 서버 구성
4. 배포
5. DB 스키마 변경
6. 계정과 권한
7. 어드민 상품등록
8. 데이터 모델에서 알아둘 것
9. 이미지와 캐시
10. 감사 기록
11. 작업 컨벤션
12. 알려진 이슈
13. 인수인계 때 할 일

---

## 1. 한눈에 보기

| 항목 | 내용 |
|---|---|
| 스택 | Next.js 15 (App Router), Prisma 7, PostgreSQL, NextAuth(Auth.js v5 베타) |
| 서버 | iwinv VPS 1대, nginx + PM2 (Vercel 아님) |
| 도메인 | hypewedding.kr (Cloudflare 경유) |
| 이미지 저장소 | Cloudflare R2, 공개 주소 `photo.hypewedding.kr` |
| 메일 | Resend (회원가입 인증 코드, 비밀번호 재설정) |
| 통계 | Google Analytics 4 (어드민 대시보드에서 GA Data API로 조회) |
| 어드민 주소 | `/gatekeeper-7f3k9` (로그인), `/gatekeeper-7f3k9/panel` (대시보드). `/admin`은 일부러 없는 주소라 404 |

**브랜드 2개**

- Hype Wedding(메인, `/`)과 Hype Snap(`/hype-snap`)이 같은 코드와 DB를 씁니다
- 구분은 `Director.category`('wedding' 또는 'snap')와 `Product.section`으로 합니다
- 섹션 이름은 `Photographers in <지역>`(웨딩), `Casual Photoshoot in <지역>`(스냅) 형식입니다. 끝의 지역명이 상품 번호 앞 글자(`JEJU 01`)로 쓰여서 형식을 바꾸면 번호 표시도 바뀝니다 (`lib/product-number.ts`)
- 웨딩은 제주, 서울만, 스냅은 제주, 서울, 경주, 부산을 운영합니다
- 페이지 브랜드는 주소의 `?brand=hype-snap`으로 정해집니다. 링크를 새로 만들 때 Snap 화면에서 넘어가는 링크면 brand를 같이 넘겨야 합니다
- Hype Snap은 2026-09-30부터 정식 오픈입니다. 예전 `COMING_SOON` 플래그는 완전히 지웠습니다
- Our Service, Editorial(매거진)은 두 브랜드 공용 콘텐츠입니다 (의도된 설계)

## 2. 로컬 개발

```bash
npm install
npm run dev        # .next, node_modules/.cache 지우고 next dev 실행
npm run test       # vitest
npx tsc --noEmit   # 타입체크
npm run lint       # eslint (app/generated는 제외)
npm run seed       # 어드민 계정과 매거진 master 회원 생성 (아래 6번)
```

`.env`는 레포에 없어서 따로 전달합니다. 운영 서버 `/root/hypepig/.env`에 있는 변수는 아래와 같습니다.

| 변수 | 용도 |
|---|---|
| `DATABASE_URL` | PostgreSQL 접속 |
| `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST` | NextAuth (회원 로그인) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | 구글 로그인 |
| `ADMIN_JWT_SECRET` | 어드민 로그인 토큰 서명 |
| `ENCRYPTION_KEY` | 회원, 어드민 개인정보 칸 암호화 (`lib/encryption.ts`). **바뀌면 기존 데이터를 못 읽습니다** |
| `NEXT_PUBLIC_SITE_URL` | 메일 링크, sitemap 주소 |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | 메일 발송. 키가 없으면 보내지 않고 로그만 남기고, 인증 코드는 DB `EmailVerification.token`에서 볼 수 있습니다 |
| `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE_URL` | 이미지 업로드, 삭제 |
| `R2_BACKUP_BUCKET`, `R2_BACKUP_ENDPOINT`, `R2_BACKUP_ACCESS_KEY_ID`, `R2_BACKUP_SECRET_ACCESS_KEY` | DB 백업 업로드 (별도 private 버킷) |
| `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL`, `GA_PRIVATE_KEY` | 대시보드 방문자 통계 |
| `DEV_PASSWORD`, `MINJU_PASSWORD`, `MORGAN_PASSWORD` | seed가 만드는 어드민 계정 비밀번호 |
| `MAGAZINE_DEV_PASSWORD`, `MAGAZINE_MINJU_PASSWORD`, `MAGAZINE_MORGAN_PASSWORD` | seed가 만드는 매거진 master 회원 비밀번호 |

- R2 버킷은 로컬과 운영이 같이 씁니다. 로컬에서 사진을 올리거나 지워도 운영 버킷에 반영되니 조심하세요
- 로컬 `.env`에 실제 Resend 키를 넣으면 테스트 메일이 실제로 나갑니다
- `.env`에서 값에 공백이나 특수문자가 있으면 따옴표로 감싸야 셸에서 `source`할 때 깨지지 않습니다. 스크립트에서 읽을 때는 `node --env-file=.env`를 쓰는 게 안전합니다

## 3. 서버 구성

- 서버 레포: `/root/hypepig` (빌드용)
- 실행 중인 앱: `/root/hypepig-live` (PM2가 여기서 실행, 설정은 `deploy/ecosystem.config.cjs`)
- 직전 버전: `/root/hypepig-prev` (배포 실패 시 자동 복구용)
- PM2는 프로세스 1개(fork 모드)입니다. 로그인 시도 제한 같은 카운트를 메모리에 두고 있어서, 프로세스를 늘리면 `lib/rate-limit.ts`를 공유 저장소로 바꿔야 합니다
- nginx가 앞에서 받아서 `127.0.0.1:3000`으로 넘깁니다. 앱 포트는 외부에서 직접 접속이 막혀 있습니다. 실제 손님 IP는 nginx가 넣는 `X-Real-IP`로 읽습니다
- 점검 모드: `/var/www/hypepig/maintenance.flag` 파일이 있으면 nginx가 점검 페이지를 보여줍니다 (`deploy/maintenance-on.sh`, `maintenance-off.sh`, 설정 예시는 `deploy/nginx-maintenance-snippet.conf`)

**크론탭** (레포에 기록이 안 남아서 서버에서 `crontab -l`로 확인)

```
0 4 * * * /bin/bash /root/hypepig/deploy/db-backup.sh >> /root/db-backups/backup.log 2>&1
* * * * * /bin/bash /root/hypepig/deploy/maintenance-auto-off.sh >> /root/maintenance-auto-off.log 2>&1
0 * * * * cd /root/hypepig && npx tsx scripts/cleanup-incomplete-signups.ts >> /root/hypepig/cleanup-incomplete-signups.log 2>&1
0 * * * * cd /root/hypepig && npx tsx scripts/cleanup-expired-tokens.ts >> /root/hypepig/cleanup-expired-tokens.log 2>&1
```

| 작업 | 설명 |
|---|---|
| DB 백업 | 매일 새벽 4시 `pg_dump` → `/root/db-backups/hypewedding_날짜.sql` (30일 보관) + R2 백업 버킷 업로드 |
| 점검 모드 자동 해제 | `maintenance-on.sh 5`처럼 분을 주고 켠 점검을 시간이 지나면 끔 |
| 미완료 가입 정리 | 온보딩을 안 끝낸 구글 회원을 가입 1시간 뒤 삭제 |
| 만료 토큰 정리 | 지난 인증 코드, 재설정 토큰 삭제 |

- 손으로 뜬 백업은 `/root/backups/`에 있습니다
- 크론 로그(`/root/hypepig/*.log`)는 로테이션이 없어서 커지면 직접 비워야 합니다

## 4. 배포

`main`에 push되면 GitHub Actions(`.github/workflows/deploy.yml`)가 SSH로 서버에 들어가서 `git pull` 후 `deploy/deploy.sh`를 실행합니다. 배포 단계는 이 스크립트 하나에만 있습니다.

1. `npm install`
2. 빌드 (`/root/hypepig`에서, 실행 중인 앱은 영향 없음)
3. `prisma migrate deploy`
4. 결과물을 `/root/hypepig-new`에 모음 (지금 앱의 이미지 캐시도 넘겨받음)
5. 점검 모드 ON → 폴더 교체 → `pm2 restart` → 30초 안에 응답하는지 확인 → 점검 모드 OFF

- 점검 페이지는 5번의 몇 초 동안만 보입니다
- 빌드나 마이그레이션이 실패하면 거기서 멈추고 사이트는 이전 버전 그대로 돕니다
- 새 버전이 응답하지 않으면 `/root/hypepig-prev`로 자동으로 되돌리고, 실패한 버전은 `/root/hypepig-live.failed`에 남깁니다
- 중간에 어떻게 끝나든 점검 모드는 항상 꺼집니다
- 배포가 겹치면 뒤의 것은 기다리거나(Actions concurrency) 막힙니다(flock)
- 손으로 배포할 때: `cd /root/hypepig && git pull origin main && bash deploy/deploy.sh`
- `scripts/`, 최상위 `*.md`만 바뀐 push는 배포를 안 돕니다. `docs/` 안 파일은 배포가 돕니다
- 머지 한 번이 곧 운영 배포라서 여러 수정을 한 PR로 묶어서 올리는 걸 권합니다

**주의**

- 서버에서 손으로 `npm install`을 하면 `package-lock.json`이 바뀐 채 남습니다. 워크플로가 `git pull` 전에 되돌리긴 하지만 손으로 작업했다면 확인하세요
- 로컬 dev 서버는 스키마를 바꾼 뒤 완전히 재시작해야(`pkill -f "next dev"; rm -rf .next; npm run dev`) 옛날 Prisma Client를 안 씁니다

## 5. DB 스키마 변경

2026-10-12부터 마이그레이션 방식입니다.

1. `prisma/schema.prisma` 수정
2. 로컬에서 `npx prisma migrate dev --name 변경내용`
3. 생긴 `prisma/migrations/...` 폴더까지 커밋
4. 배포 때 `prisma migrate deploy`가 아직 적용 안 된 것만 실행

- `db push`는 쓰지 마세요. 마이그레이션 기록과 실제 DB가 어긋납니다 (09-14 리뷰 title 변경이 그래서 `20261012000000_review_title_optional`로 뒤늦게 기록됐습니다)
- 칸 삭제처럼 데이터가 사라지는 변경은 SQL 파일에 그대로 보이니 커밋 전에 확인하고, 운영 적용 전에 그 데이터를 덤프해 두세요
- 운영 `_prisma_migrations`에는 2026-06~09월 옛 기록이 남아 있어서 `migrate status`에 "not found locally"가 나오는데, 레포는 09-12 `baseline_sync`로 정리해 둔 상태라 배포에는 영향이 없습니다

## 6. 계정과 권한

**master가 두 종류입니다**

| 구분 | 테이블 | 로그인 | 하는 일 |
|---|---|---|---|
| 어드민 계정 | `Admin` | `/gatekeeper-7f3k9` (별도 JWT 쿠키, 2시간) | 대시보드, 상품, 히어로 이미지, 회원 목록, 감사 기록. role은 master, manager |
| 매거진 master 회원 | `User` (role = 'master') | 일반 회원 로그인 | 매거진 작성, 리뷰 추천 지정, 리뷰와 댓글 관리 |

- 둘 다 `npm run seed`(`prisma/seed.ts`)로 만듭니다. 비밀번호는 `.env`의 `*_PASSWORD`에서 읽습니다
- 매거진 master 회원은 이메일 인증 없이 만들어져서 로그인 때 인증 확인에서 예외 처리돼 있습니다 (`auth.ts`)
- 어드민 계정 관리(Account Setting, master만)
  - 변경 기록이 남은 계정은 삭제할 수 없고 비활성화만 됩니다. 기록을 지우면 누가 바꿨는지 추적이 끊겨서 일부러 막았습니다
  - 비활성화하면 그 계정은 로그인 중이어도 다음 요청부터 바로 막힙니다
  - 본인 계정은 비활성화, 삭제할 수 없습니다
  - 로그인 15분에 10번 실패하면 잠기고, 하위 계정은 master가 풀 수 있습니다
- 어드민 미들웨어(`proxy.ts`)는 토큰 서명만 보고, 계정이 살아 있는지와 role은 각 API에서 `lib/admin-auth.ts`가 DB로 다시 확인합니다
- 비밀번호를 바꿔도 다른 기기의 기존 로그인은 끊지 않습니다 (결정 사항). 의심되는 어드민 계정은 비활성화로 바로 끊으세요

**회원**

- 이메일 가입: 이메일로 받은 6자리 코드를 확인한 뒤에 계정이 만들어집니다
- 구글 가입: 처음 로그인하면 `/onboarding`에서 추가 정보를 받습니다. 온보딩을 안 끝낸 회원은 리뷰, 댓글을 못 쓰고, 1시간 뒤 크론이 계정을 지웁니다
- 회원 이름, 전화번호, 생년월일은 `ENCRYPTION_KEY`로 암호화해서 저장합니다
- 상품 가격은 로그인한 회원에게만 보입니다. 상세 페이지 HTML에는 0으로 나가고 실제 값은 `/api/products/[id]/pricing`에서만 내려줍니다

**비회원 리뷰, 댓글**

- 이름과 4자 이상 비밀번호로 작성하고, 수정, 삭제도 그 비밀번호로 합니다
- 입력값 검증은 `lib/review-validation.ts` 한곳에서 합니다 (작성, 수정, 댓글 공용)

## 7. 어드민 상품등록

- 화면: `components/admin/product-full-panel.tsx` (상품 생성, 수정을 한 폼에서, 큰 파일)
- 저장: `lib/admin/product-full-service.ts`
- **저장은 전체 교체 방식입니다.** 수정 저장하면 그 상품의 작가, 패키지, 사진 연결을 전부 지우고 폼 내용대로 다시 만듭니다. 그래서 저장할 때마다 작가 id가 바뀝니다
  - 리뷰의 작가 연결은 저장 때 이름, 지역, 카테고리가 같은 새 작가가 한 명이면 자동으로 다시 연결합니다. 이름을 바꾸거나 같은 조건 작가가 둘 이상이면 연결이 끊기고, 리뷰는 남지만 작가 배지와 필터에서 빠집니다
  - 애드온, 포함 사항, 파트너 본체는 다른 패키지가 아직 쓰고 있으면 지우지 않습니다
  - 어드민 탭을 오래 열어둔 채 저장하면 그 사이 DB에서 직접 고친 내용을 덮어씁니다. DB를 직접 만졌다면 어드민은 새로고침 후 쓰세요
- 저장 전에 막는 것
  - 가격이 비었거나 숫자가 아닐 때 (0원은 상세 페이지에서 가격이 숨겨져서, 2026-10-06에 실제로 한 패키지 가격이 6일간 안 보였던 일이 있음)
  - 보정 사진 수가 숫자가 아닐 때 (DB 칸이 정수)
  - 사진 업로드가 아직 안 끝났을 때
  - 서버(`lib/admin/product-full-types.ts`)도 가격, 타입을 다시 검사합니다
- 마지막 남은 작가, 패키지는 지울 수 없고, 작가, 패키지 삭제는 확인창을 거칩니다
- 작가 번호(`#3-1` 등)는 직접 입력하지 않고 섹션 안 상품 순서로 자동 계산합니다. 상품 순서를 바꾸면 다시 매깁니다
- 순서 변경(패키지, 파트너, 애드온, 히어로 이미지)은 전부 `lib/admin/reorder.ts`의 `moveItem()`을 씁니다
- 사진 업로드(`/api/admin/images/upload`)는 원본(1920px), 웹용(1200px), 썸네일(640px) webp와 블러용 16px base64를 한 번에 만듭니다. 사진 수 단위칸(photos)은 저장되지 않아서 읽기 전용입니다

## 8. 데이터 모델에서 알아둘 것

- **Review.location**은 소문자('jeju'), **Director.location**은 첫 글자 대문자('Jeju')입니다. `/api/directors`에서 변환합니다
- **Partner**: `name`(관리용)과 `displayName`(공개용)이 따로 있습니다. 인스타 계정은 `PartnerInstagram`(1:N). 옛날 `Partner.instagram` 문자열 칸은 쓰지 마세요
- **PackagePartner**: `order`로 패키지 안 파트너 순서를 정합니다. 포토그래퍼는 이 테이블이 아니라 `Director`에서 오고 항상 맨 앞입니다
- **Addon**: 같은 `displayName`인데 가격, 설명이 다른 버전이 `name`에 "(버전 N)"으로 구분돼 있습니다. 화면엔 `displayName`만 나옵니다
- **blurDataUrl**(`Product`, `ProductImage`, `PackageImage`): 블러 미리보기용 base64. DB에 직접 사진을 넣는 스크립트가 이 칸을 안 채우면 블러 없이 보일 뿐 문제는 없습니다
- **Comment**: 삭제하면 행을 지우지 않고 내용만 비웁니다. 행을 지우면 답글까지 cascade로 같이 지워지기 때문입니다
- 클라이언트 원본 데이터 검수는 끝난 상태입니다. 다시 대조할 일이 생기면 `Director.number`와 `location`을 키로 맞추세요 (이름이나 인스타로 맞추면 겹칩니다)

## 9. 이미지와 캐시

- R2에 올릴 때 `Cache-Control: public, max-age=31536000, immutable`을 붙입니다 (`lib/r2.ts`). 파일명에 매번 UUID가 붙어서 주소가 재사용되지 않으니 오래 캐시해도 안전합니다
- Cloudflare 대시보드에 `photo.hypewedding.kr/*` "캐시 제어 헤더가 있으면 사용" 규칙이 있습니다 (레포에는 없는 설정). 캐시 확인은 `curl -I`(HEAD)가 아니라 GET으로 해야 합니다
- 목록 썸네일은 우리 서버(`/_next/image`)를 거치지 않고 R2에서 바로 받습니다. 서버를 거치면 해외 Cloudflare와 한국 서버 왕복 때문에 장당 1~3초가 걸렸습니다
- 상세 페이지: PC는 갤러리 사진을 3장씩 미리 받고, 상품 카드를 누르는 순간 첫 사진을 미리 받습니다
- 블러 미리보기는 HTML에 바로 들어가고, 이미 캐시된 사진은 블러를 건너뜁니다 (`image-gallery.tsx`)
- 무료 Cloudflare 플랜은 한국 요청을 해외 엣지로 보내서 첫 요청이 느릴 수 있습니다
- 리뷰처럼 로그인 정보를 읽는 페이지는 코드에 `revalidate = 60`이 있어도 매 요청 새로 그려집니다
- `robots.txt`, `sitemap.xml`은 `app/robots.ts`, `app/sitemap.ts`에서 만듭니다

## 10. 감사 기록

어드민 Audit Log 화면에서 봅니다. 앱에서는 지울 수 없습니다(삭제 API를 일부러 안 만듦).

- 상품 등록, 수정, 삭제 (제목, 작가 수, 패키지 수 요약)
- 상품 제목, 대표 이미지, 순서 단순 수정 (칸별)
- 회원 목록 열람과 엑셀 다운로드
- 어드민 계정 생성, 활성/비활성, 비밀번호 변경 (비밀번호 값은 안 남김)
- DB를 손으로 고친 경우는 직접 한 줄 남겨두는 걸 권합니다 (2026-10-12 Muhwagwa 가격 복구 기록 참고)

## 11. 작업 컨벤션

- 운영 DB, 서버를 건드리는 작업은 백업 먼저, 로컬에서 먼저 확인 후 반영
- 임시 스크립트(`scripts/tmp-*.ts`)는 로컬, 서버 둘 다 쓰고 나면 바로 삭제. `scripts/`에는 크론이 쓰는 정리 스크립트 2개만 둡니다
- 커밋, PR 제목은 `feat:`, `fix:`, `chore:`, `docs:` 같은 접두어를 붙입니다
- 코드 주석은 "왜 이렇게 했는지"만 짧게 남깁니다. 같은 규칙이 여러 파일에 복사된 곳은 주석에 위치를 적어뒀으니 바꿀 때 같이 바꾸세요 (회원 비밀번호 규칙, 스크롤 등장 훅, 작가 배지 형식)

## 12. 알려진 이슈

고치지 않고 남겨둔 것입니다. 자세한 내용은 별도 코드리뷰 체크리스트에 있습니다.

**보안, 계정**

- 로그인 시도 제한이 메모리에 있어서 배포, 재시작 때 초기화됩니다
- 구글로만 가입한 계정은 재인증 없이 비밀번호 설정, 탈퇴가 됩니다 (확인할 비밀번호가 없음)
- 이미 가입된 이메일로 가입하면 성공처럼 보이고 아무 일도 안 일어납니다 (가입 여부를 숨기려는 동작이라 안내 문구 개선만 필요)
- 리뷰, 댓글 API 응답에 작성자 이름이 그대로 들어갑니다 (목록 화면은 이름을 가려서 보여줌)
- 비회원 비밀번호 확인 경로 3개의 시도 제한이 따로 계산됩니다
- 미인증 이메일 로그인 안내 분기가 실제로는 안 탑니다 (지금은 미인증 계정이 생길 수 없어서 영향 없음)
- CSP에 `unsafe-inline`, HSTS 없음 (`next.config.ts`)

**어드민**

- 회원 이름 검색은 구글 가입자만 됩니다 (이메일 가입자 이름은 암호화돼 있어서 DB에서 못 찾음)
- 작가 번호가 지역을 바꾸거나 할 때 겹칠 수 있다는 보고가 있습니다 (아직 재현해 보지 않음)
- 감사 기록 외 대시보드 "오늘"은 GA 속성 시간대 기준입니다

**R2**

- 사진 교체, 삭제, 저장 안 한 업로드에서 R2에 안 쓰는 파일이 남습니다 (상품, 매거진 모두). 정리 스크립트는 없습니다

**공개 화면**

- Snap 페이지에서 1:1 채팅 버튼이 처음에 초록으로 보였다가 파랑으로 바뀝니다 (브랜드가 화면을 그린 뒤에 정해지는 구조)
- 검색 창, 헤더 드롭다운 키보드 조작이 안 됩니다

**서버, 배포**

- 서버 Node.js가 20입니다 (2026-04 지원 종료). AWS SDK가 배포 로그에 경고를 냅니다. 22 이상으로 올려야 합니다
- next-auth가 베타 버전입니다
- GitHub Actions의 `appleboy/ssh-action@master`가 버전 고정이 아닙니다
- DB 백업을 복구해 보는 검증, 실패 알림이 없습니다
- 외래키 일부에 인덱스가 없습니다 (`Package.directorId` 등, 지금 데이터 크기에서는 영향 없음)

## 13. 인수인계 때 할 일

- [ ] `.env` 전체를 안전한 방법으로 전달 (특히 `ENCRYPTION_KEY`는 바뀌면 회원 개인정보를 못 읽음)
- [ ] 운영 어드민 `dev` 계정 비활성화 (Account Setting에서)
- [ ] 새 저장소의 GitHub Actions secrets 등록 (`HOST`, `USERNAME`, `HYPE`), 서버 `/root/hypepig`의 git remote를 새 저장소로 변경
- [ ] 예전 저장소의 배포 secrets 삭제, 서버에 등록된 예전 배포 키 제거
- [ ] 구글 OAuth 클라이언트(리디렉션 주소), GA 서비스 계정, Resend 발신 도메인, Cloudflare(DNS, R2, 캐시 규칙) 접근 권한 이전
- [ ] 서버 SSH 접속 정보 전달
