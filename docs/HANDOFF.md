## 1. 인계 범위

- 소스 코드 전체 (`node_modules`, `.next`, `.git`, `.env` 제외). `.env`는 서버 `/root/hypepig/.env`에 있습니다
- 운영 서버 1대와 그 위의 DB, 배포 설정
- 이미지 저장소(Cloudflare R2), 도메인, 외부 서비스 계정 (2장)

## 2. 계정과 접근 권한

비밀번호, 키는 이 문서에 적지 않습니다. 서비스 키는 서버 `/root/hypepig/.env`에 있습니다. 아래는 인계 후 인수자 명의로 바꾸거나 권한을 넘겨받아야 하는 목록입니다.

| 서비스             | 용도                                                  | 인계 방법                                          |
| ------------------ | ----------------------------------------------------- | -------------------------------------------------- |
| iwinv              | 운영 서버(VPS)                                        | 서버 SSH 키, root 접속 정보 전달                   |
| GitHub             | 소스 저장소, 배포(Actions)                            | 새 저장소에 코드 올리고 Actions secrets 등록 (5장) |
| Cloudflare         | DNS, CDN, R2 이미지 저장소, 캐시 규칙                 | 계정 또는 멤버 권한 이전                           |
| hosting.kr (메가존) | hypewedding.kr 도메인 구매, 연장 (만료 2028-07-05). 네임서버는 Cloudflare로 넘겨서 DNS는 Cloudflare에서 관리 | 클라이언트 소유 |
| Google Cloud | 구글 로그인(OAuth 클라이언트), GA4 조회용 서비스 계정. 프로젝트 `hpyewedding` | **인계자 개인 계정.** 인계자가 프로젝트 IAM에 인수자를 소유자로 추가하고 빠짐. 코드, `.env`는 그대로. 넘겨받은 뒤 OAuth 동의 화면(브랜딩)의 지원 이메일, 개발자 연락처를 인수자 메일로 바꾸세요 (구글 로그인 화면에 보이는 메일) |
| Google Analytics 4 | 방문자 통계 | **인계자 개인 계정.** 인계자가 GA 관리 → 계정 액세스 관리에 인수자를 관리자로 추가하고 빠짐. 측정 ID, `.env`는 그대로 |
| Resend | 인증 코드, 비밀번호 재설정 메일 | **인계자 개인 계정.** 인수자가 새 계정을 만들고 hypewedding.kr 발신 도메인 DNS 인증 후 `.env`의 `RESEND_API_KEY` 교체. 교체 전까지 회원가입 메일이 안 나갈 수 있으니 순서 주의 |
| Google 폼 | 문의 접수 (응답이 폼 주인 계정으로 감) | 클라이언트 소유 |
| WhatsApp, WeChat, LINE, 인스타그램, 연락 이메일 | 손님 상담 채널 | 클라이언트 소유 |
| Google Search Console | 검색 노출 관리 (`public/googlecdeaccd19f31ca00.html`이 소유 확인 파일) | 클라이언트 소유 |
| 사이트 어드민 | 상품, 히어로 이미지, 회원 관리 | 7장 계정 표 참고 |

## 3. 시스템 구성

```
손님 브라우저
   │
Cloudflare (DNS, CDN)
   ├── hypewedding.kr ─────────▶ iwinv VPS
   │                               nginx (443) ─▶ Next.js 앱 (PM2, 127.0.0.1:3000)
   │                                                   │
   │                                               PostgreSQL 14 (같은 서버)
   └── photo.hypewedding.kr ───▶ Cloudflare R2 (상품, 리뷰, 매거진 이미지)
```

| 항목   | 내용                                                                  |
| ------ | --------------------------------------------------------------------- |
| 서버   | iwinv VPS, Ubuntu 22.04, 2코어, 메모리 2GB, 디스크 49GB               |
| 런타임 | Node.js 20 (서버), nginx 1.18, PM2 7, PostgreSQL 14                   |
| 앱     | Next.js 15 (App Router, standalone 빌드), Prisma 7, NextAuth v5(베타) |
| 메일   | Resend                                                                |
| 통계   | GA4 (어드민 대시보드에서 GA Data API로 조회)                          |

**서버 디렉터리**

| 경로                 | 내용                                  |
| -------------------- | ------------------------------------- |
| `/root/hypepig`      | 소스(git), 빌드하는 곳, `.env`        |
| `/root/hypepig-live` | 실제 실행 중인 앱 (PM2가 여기서 실행) |
| `/root/hypepig-prev` | 직전 배포 버전 (되돌리기용)           |
| `/root/db-backups`   | 매일 자동 DB 백업 (30일 보관)         |
| `/root/backups`      | 손으로 뜬 DB 백업                     |
| `/var/www/hypepig`   | 점검 페이지와 점검 모드 표시 파일     |

- 앱 포트(3000)는 외부에서 직접 접속이 막혀 있고 nginx를 거쳐야 합니다
- 방화벽(ufw)은 SSH, 80, 443만 열려 있고, SSH는 키로만 로그인됩니다 (비밀번호 로그인 꺼짐). 서버 처음 만들 때 쓴 설정은 `deploy/server-init-script.sh` (fail2ban, ufw, 자동 보안 업데이트)
- nginx 설정은 `deploy/nginx/`에 서버와 같은 내용으로 있습니다. 서버에서 바꾸면 레포 파일도 같이 고치세요
  - `hypewedding.kr.conf` → 서버 `/etc/nginx/sites-available/hypewedding.kr` (업로드 한도 50MB, 점검 모드)
  - `cloudflare-realip.conf` → 서버 `/etc/nginx/conf.d/` (Cloudflare 뒤의 손님 실제 IP 복원. 없으면 IP별 시도 제한이 Cloudflare 서버 IP 기준으로 걸림. Cloudflare IP 목록이 바뀌면 갱신)
  - 바꾼 뒤에는 `nginx -t`로 검사하고 `systemctl reload nginx`
- SSL 인증서는 Cloudflare Origin 인증서(`/etc/nginx/ssl/`)라 2041년까지 갱신할 필요가 없습니다. Cloudflare SSL 모드가 Full 또는 Full(strict)이어야 합니다
- 서버가 재부팅돼도 nginx, PostgreSQL, PM2(앱)는 자동으로 다시 켜집니다
- PM2 프로세스는 1개입니다. 로그인 시도 횟수 제한을 메모리에 두고 있어서 프로세스를 늘리면 `lib/rate-limit.ts`를 Redis 같은 공유 저장소로 바꿔야 합니다

## 4. 개발 환경

Node.js 20 이상, PostgreSQL이 필요합니다.

```bash
npm install
npm run dev        # 개발 서버 (localhost:3000)
npm run test       # 단위 테스트 (vitest)
npx tsc --noEmit   # 타입 체크
npm run lint       # eslint
npm run seed       # 어드민 계정과 매거진 관리 회원 생성
```

**로컬 DB 준비 (처음 한 번)**

```bash
createdb hypewedding                 # 로컬 PostgreSQL에 빈 DB 생성
# .env의 DATABASE_URL을 로컬 DB로 지정한 뒤
npx prisma migrate deploy            # 테이블 생성
npm run seed                         # 어드민 계정, 매거진 관리 회원 생성
```

- 상품, 리뷰 같은 실제 데이터가 필요하면 운영 백업 파일을 빈 DB에 넣으면 됩니다 (6장 복구 방법과 같음). 회원 개인정보가 들어 있으니 개인 컴퓨터에 오래 두지 마세요
- 운영 DB가 PostgreSQL 14라서 운영 백업을 받을 때는 로컬 `pg_dump`도 14 이상이어야 합니다

**환경변수 (`.env`)**

운영 값은 서버 `/root/hypepig/.env`에 있습니다. 로컬 개발용은 이걸 복사해서 `DATABASE_URL`만 로컬 DB로 바꿔 쓰면 됩니다.

| 변수                                                                                                               | 용도                                                                                              |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                                                     | PostgreSQL 접속                                                                                   |
| `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST`                                                                       | 회원 로그인(NextAuth)                                                                             |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`                                                                             | 구글 로그인                                                                                       |
| `ADMIN_JWT_SECRET`                                                                                                 | 어드민 로그인 토큰 서명                                                                           |
| `ENCRYPTION_KEY`                                                                                                   | 회원, 어드민 개인정보 암호화. **값이 바뀌면 기존 데이터를 못 읽습니다**                           |
| `NEXT_PUBLIC_SITE_URL`                                                                                             | 메일 링크, sitemap 주소                                                                           |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`                                                                              | 메일 발송. 키가 없으면 보내지 않고 로그만 남김 (인증 코드는 DB `EmailVerification`에서 확인 가능) |
| `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE_URL` | 이미지 업로드, 삭제                                                                               |
| `R2_BACKUP_BUCKET`, `R2_BACKUP_ENDPOINT`, `R2_BACKUP_ACCESS_KEY_ID`, `R2_BACKUP_SECRET_ACCESS_KEY`                 | DB 백업 보관용 별도 버킷                                                                          |
| `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL`, `GA_PRIVATE_KEY`                                                              | 대시보드 방문자 통계                                                                              |
| `DEV_PASSWORD`, `MINJU_PASSWORD`, `MORGAN_PASSWORD`                                                                | seed가 만드는 어드민 계정 비밀번호                                                                |
| `MAGAZINE_DEV_PASSWORD`, `MAGAZINE_MINJU_PASSWORD`, `MAGAZINE_MORGAN_PASSWORD`                                     | seed가 만드는 매거진 관리 회원 비밀번호                                                           |

**주의**

- R2 버킷은 개발과 운영이 같이 씁니다. 로컬에서 사진을 올리거나 지우면 운영 버킷에 그대로 반영됩니다
- 로컬에 실제 Resend 키를 넣으면 테스트 메일이 실제로 나갑니다
- `.env` 값에 공백, 특수문자가 있으면 따옴표로 감싸세요. 스크립트에서는 `node --env-file=.env`로 읽는 게 안전합니다
- 스키마를 바꾼 뒤에는 개발 서버를 완전히 다시 켜야(`npm run dev`) 새 Prisma Client를 씁니다
- 로컬에서 구글 로그인을 테스트하려면 Google Cloud OAuth 클라이언트의 승인된 리디렉션 URI에 `http://localhost:3000/api/auth/callback/google`이 있어야 합니다

## 5. 배포와 되돌리기

### 자동 배포

`main` 브랜치에 push되면 GitHub Actions(`.github/workflows/deploy.yml`)가 서버에 SSH로 접속해서 `git pull` 후 `deploy/deploy.sh`를 실행합니다.

1. `npm install`
2. 빌드 (실행 중인 앱에는 영향 없음)
3. DB 마이그레이션 (`prisma migrate deploy`)
4. 새 결과물을 `/root/hypepig-new`에 모음
5. 점검 모드 켜기 → 폴더 교체 → `pm2 restart` → 응답 확인 → 점검 모드 끄기

- 손님에게 점검 페이지가 보이는 건 5번의 몇 초뿐입니다
- 빌드나 마이그레이션이 실패하면 그 자리에서 멈추고, 사이트는 이전 버전으로 계속 돕니다
- 새 버전이 30초 안에 응답하지 않으면 자동으로 이전 버전으로 되돌리고, 실패한 버전은 `/root/hypepig-live.failed`에 남깁니다
- 배포가 동시에 두 개 돌지 않게 막혀 있습니다
- `scripts/`, 최상위 `*.md`만 바뀐 push는 배포하지 않습니다
- GitHub Actions secrets: `HOST`(서버 주소), `USERNAME`(SSH 사용자), `HYPE`(SSH 개인키)

### 새 GitHub 저장소로 옮기기 (인계 후 처음 한 번)

서버는 배포 때 `/root/hypepig`의 `origin`에서 코드를 받습니다. 저장소를 새로 만들면 서버도 새 저장소를 보게 바꿔야 자동 배포가 됩니다.

1. 받은 소스를 새 저장소에 올립니다
2. 서버에서 새 저장소를 읽을 키를 만들고, 공개키를 새 저장소의 Settings → Deploy keys에 등록합니다 (읽기 전용)
   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/github_deploy_key -N ""   # 기존 파일을 덮어씀
   cat ~/.ssh/github_deploy_key.pub
   ```
   서버 `~/.ssh/config`에 github.com은 이 키를 쓰도록 이미 설정돼 있습니다
3. 서버 소스 폴더를 새 저장소에 맞춥니다
   ```bash
   cd /root/hypepig
   rm -rf .git && git init -b main
   git remote add origin git@github.com:<새 계정>/<새 저장소>.git
   git fetch origin && git reset --hard origin/main
   ```
   `.env`는 git에 없는 파일이라 그대로 남습니다
4. GitHub Actions가 서버에 접속할 키를 만들어 공개키는 서버 `/root/.ssh/authorized_keys`에, 개인키는 새 저장소 secrets `HYPE`에 넣고 `HOST`, `USERNAME`(root)도 등록합니다
5. 아무 변경이나 `main`에 push해서 Actions 배포가 성공하는지 확인합니다

### 손으로 배포

```bash
ssh root@서버
cd /root/hypepig && git pull origin main && bash deploy/deploy.sh
```

### 배포 후 문제가 생겼을 때 되돌리기

배포는 성공했는데 새 버전에 버그가 있는 경우입니다.

```bash
cd /root
mv hypepig-live hypepig-bad && mv hypepig-prev hypepig-live
pm2 restart hypepig
```

- 이후 GitHub에서 문제 커밋을 revert해서 `main`도 맞춰 두세요. 안 그러면 다음 배포 때 같은 코드가 다시 올라갑니다
- DB 마이그레이션은 자동으로 되돌아가지 않습니다. 마이그레이션이 포함된 배포를 되돌릴 때는 필요하면 백업으로 복구합니다 (6장)

## 6. 운영

### 정기 작업 (서버 crontab)

크론은 레포에 기록이 남지 않으니 서버에서 `crontab -l`로 확인하세요.

| 주기       | 작업                                    | 설명                                                                |
| ---------- | --------------------------------------- | ------------------------------------------------------------------- |
| 매일 04:00 | `deploy/db-backup.sh`                   | DB 전체 백업 → `/root/db-backups` (30일 보관) + R2 백업 버킷 업로드 |
| 1분마다    | `deploy/maintenance-auto-off.sh`        | 시간을 정해서 켠 점검 모드를 시간이 되면 끔                         |
| 매시 정각  | `scripts/cleanup-incomplete-signups.ts` | 온보딩을 안 끝낸 구글 가입 회원을 1시간 뒤 삭제                     |
| 매시 정각  | `scripts/cleanup-expired-tokens.ts`     | 만료된 인증 코드, 재설정 토큰 삭제                                  |

### DB 백업과 복구

- 백업 파일: `/root/db-backups/hypewedding_YYYYMMDD_040001.sql` (일반 SQL 형식)
- 운영 DB에 손을 대기 전에는 먼저 수동 백업을 떠 두세요
  ```bash
  cd /root/hypepig
  pg_dump "$(node --env-file=.env -e 'process.stdout.write(process.env.DATABASE_URL)')" > /root/backups/before-작업명-$(date +%Y%m%d_%H%M%S).sql
  ```
- 복구는 빈 DB에 넣는 방식입니다. 운영 DB에 바로 덮어쓰지 말고, 새 DB를 만들어 복구하고 확인한 뒤 `.env`의 `DATABASE_URL`을 바꾸고 `pm2 restart hypepig` 하세요
  ```bash
  su postgres -c "createdb -O <DB사용자> hypewedding_restore"
  psql "postgresql://.../hypewedding_restore" < /root/db-backups/hypewedding_YYYYMMDD_040001.sql
  ```
- 서버 디스크가 망가진 경우에는 R2 백업 버킷에서 같은 파일을 받아 쓰면 됩니다

### 점검 모드

```bash
bash /root/hypepig/deploy/maintenance-on.sh      # 켜기 (끌 때까지 유지)
bash /root/hypepig/deploy/maintenance-on.sh 10   # 10분 카운트다운으로 켜기, 시간 되면 자동 해제
bash /root/hypepig/deploy/maintenance-off.sh     # 끄기
```

### 로그 위치

| 로그             | 위치                                                              |
| ---------------- | ----------------------------------------------------------------- |
| 앱               | `pm2 logs hypepig` (`/root/.pm2/logs/hypepig-*.log`)              |
| nginx 접속, 에러 | `/var/log/nginx/access.log`, `error.log` (날짜별로 압축 보관)     |
| DB 백업          | `/root/db-backups/backup.log`                                     |
| 정리 크론        | `/root/hypepig/cleanup-*.log` (로테이션 없음, 커지면 직접 비우기) |

### 장애 대응

| 증상                      | 확인 순서                                                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 사이트 전체가 안 열림     | `pm2 status` → 멈춰 있으면 `pm2 restart hypepig` → `pm2 logs hypepig`로 원인 확인 → nginx 상태 `systemctl status nginx` |
| 점검 페이지에서 안 넘어감 | `/var/www/hypepig/maintenance.flag`가 남아 있는지 확인 → `maintenance-off.sh`                                           |
| 배포 실패                 | GitHub Actions 로그 확인. 사이트는 이전 버전으로 돌고 있음                                                              |
| 이미지가 안 보임          | `photo.hypewedding.kr` 주소를 직접 열어 보기 → Cloudflare, R2 상태 확인                                                 |
| 메일이 안 감              | `pm2 logs`에서 `[resend]` 에러 확인 → Resend 대시보드 발송 기록                                                         |
| 어드민 로그인 잠김        | 15분 기다리거나, 하위 계정은 master가 Account Setting에서 잠금 해제                                                     |

## 7. 기능별 구조

### 코드 구조

| 경로                        | 내용                                                         |
| --------------------------- | ------------------------------------------------------------ |
| `app/`                      | 페이지와 API (`app/api/...`)                                 |
| `app/gatekeeper-7f3k9/`     | 어드민 로그인, 대시보드                                      |
| `components/`               | 공용 컴포넌트, `components/admin/`은 어드민 화면             |
| `lib/`                      | 공용 로직 (인증, 암호화, 이미지 처리, 입력 검증, R2, 메일)   |
| `lib/admin/`                | 어드민 상품 저장 로직                                        |
| `prisma/`                   | 스키마, 마이그레이션, seed                                   |
| `deploy/` | 배포, 백업, 점검 모드 스크립트, PM2 설정, nginx 설정, 서버 초기 설정 |
| `scripts/`                  | 크론이 쓰는 정리 스크립트 2개                                |
| `monitoring/`               | 로컬 부하 테스트 도구 (k6, Prometheus, Grafana). 운영과 무관 |
| `auth.ts`, `auth.config.ts` | 회원 로그인 설정                                             |
| `middleware.ts`, `proxy.ts` | 요청 검사 (어드민 토큰, 온보딩, CSRF Origin 확인)            |

### 브랜드

- HYPE WEDDING(`/`)과 HYPE SNAP(`/hype-snap`)이 같은 코드와 DB를 씁니다
- 페이지 브랜드는 주소의 `?brand=hype-snap`으로 정해집니다. Snap 화면에서 다른 페이지로 가는 링크를 새로 만들면 brand를 같이 넘겨야 합니다
- 상품은 섹션으로 나뉩니다: `Photographers in <지역>`(웨딩), `Casual Photoshoot in <지역>`(스냅). 웨딩은 제주, 서울, 스냅은 제주, 서울, 경주, 부산
- 섹션 끝의 지역명이 상품 번호(`JEJU 01`) 앞부분이 되므로 섹션 이름 형식을 바꾸면 번호 표시도 바뀝니다
- Our Service, Editorial(매거진)은 두 브랜드가 같이 씁니다

### 어드민

- 주소: `/gatekeeper-7f3k9` (일부러 짐작하기 어려운 주소, `/admin`은 없음)
- 메뉴: 대시보드, 히어로 이미지(웨딩, 스냅), 상품(웨딩, 스냅), 회원, 계정 관리, 감사 기록, 내 계정

| 계정 종류        | 저장 위치                    | 로그인                  | 권한                                               |
| ---------------- | ---------------------------- | ----------------------- | -------------------------------------------------- |
| 어드민 계정      | `Admin` 테이블               | 어드민 주소, 2시간 유지 | master: 전체 + 계정 관리 / manager: 계정 관리 제외 |
| 매거진 관리 회원 | `User` 테이블, role = master | 일반 회원 로그인        | 매거진 작성, 리뷰 추천 지정, 리뷰와 댓글 관리      |

- 두 종류 모두 `npm run seed`로 만들고 비밀번호는 `.env`에서 읽습니다
- `DEV_PASSWORD`, `MAGAZINE_DEV_PASSWORD`로 만든 dev 계정은 개발자용 계정이라 인수자가 그대로 씁니다. 받은 뒤 비밀번호를 바꾸세요 (어드민은 내 계정 메뉴, 매거진 회원은 비밀번호 재설정). seed를 다시 돌리면 매거진 회원 비밀번호는 `.env` 값으로 돌아가니 `.env`도 같이 바꾸세요 (어드민 계정은 이미 있으면 건드리지 않음)
- 변경 기록이 있는 어드민 계정은 삭제할 수 없고 비활성화만 됩니다. 비활성화하면 로그인 중이어도 바로 막힙니다
- 비밀번호를 바꿔도 다른 기기의 기존 로그인은 유지됩니다. 의심되는 계정은 비활성화하세요
- 감사 기록(Audit Log): 상품 등록, 수정, 삭제, 회원 목록 열람과 엑셀 다운로드, 어드민 계정 생성, 활성/비활성, 비밀번호 변경을 남깁니다. 앱에서는 지울 수 없습니다. DB를 직접 고쳤다면 감사 기록에도 한 줄 남겨 두는 걸 권합니다

### 상품 등록 (어드민)

- 화면 `components/admin/product-full-panel.tsx`, 저장 `lib/admin/product-full-service.ts`
- **저장은 전체 교체 방식입니다.** 수정 저장하면 그 상품의 작가, 패키지, 사진 연결을 지우고 폼 내용대로 다시 만듭니다. 그래서 저장할 때마다 작가 id가 바뀝니다
  - 리뷰에 걸린 작가 연결은 이름, 지역, 카테고리가 같은 새 작가가 한 명이면 자동으로 다시 붙습니다. 작가 이름을 바꾸면 기존 리뷰의 작가 배지가 빠집니다
  - 어드민 탭을 오래 열어 둔 채 저장하면 그 사이 다른 곳에서 바꾼 내용을 덮어씁니다
- 저장 전에 막는 것: 가격 빈칸 (0원 가격은 손님 화면에서 숨겨짐), 숫자가 아닌 보정 사진 수, 업로드가 안 끝난 사진
- 작가 번호(`#3-1` 등)는 섹션 안 상품 순서로 자동 계산됩니다
- 사진은 올릴 때 원본(1920px), 웹용(1200px), 썸네일(640px)과 블러 미리보기를 한 번에 만듭니다

### 회원과 리뷰

- 이메일 가입은 메일로 받은 6자리 코드를 확인해야 계정이 만들어집니다
- 구글 가입은 처음 로그인 후 `/onboarding`에서 추가 정보를 받습니다. 온보딩 전에는 리뷰, 댓글을 쓸 수 없고 1시간 뒤 자동 삭제됩니다
- 회원 이름, 전화번호, 생년월일은 암호화해서 저장합니다
- 패키지 가격은 로그인한 회원에게만 보입니다
- 비회원도 이름과 4자 이상 비밀번호로 리뷰, 댓글을 쓰고 그 비밀번호로 수정, 삭제합니다

### 이미지와 캐시

- 이미지는 R2에 올라가고 `photo.hypewedding.kr`로 서빙됩니다. 파일 이름이 매번 달라서 1년 캐시 헤더를 붙입니다
- Cloudflare 대시보드에 `photo.hypewedding.kr/*` 캐시 규칙이 있습니다 (레포에는 없는 설정). 캐시 확인은 HEAD가 아니라 GET 요청으로 하세요
- 목록 썸네일은 서버를 거치지 않고 R2에서 바로 받습니다
- `robots.txt`, `sitemap.xml`은 `app/robots.ts`, `app/sitemap.ts`에서 만듭니다

### 코드에 직접 적힌 외부 주소

바꿔야 할 일이 생기면 아래 파일을 고칩니다. 같은 값이 여러 파일에 있으니 전부 바꾸세요.

| 값 | 파일 |
|---|---|
| GA4 측정 ID (`G-42MJ74SYP4`) | `app/layout.tsx` |
| 문의 Google 폼 (웨딩, 스냅) | `app/inquiry/_components/inquiry-client.tsx`, `app/contact/_components/contact-client.tsx`, `app/product/[id]/_components/wedding-detail.tsx`, `app/booking-process/_components/booking-process-client.tsx` |
| WhatsApp, WeChat, LINE 링크 | `components/floating-contact-button.tsx`, `app/inquiry/_components/inquiry-client.tsx`, `app/review/_components/review-inquiry-sidebar.tsx` |
| 연락 이메일 | `app/inquiry/_components/inquiry-client.tsx`, `app/partnership/_components/partnership-client.tsx`, `app/_components/home-footer.tsx` |
| 인스타그램 | `app/product/[id]/_components/wedding-detail.tsx` |

### 클라이언트와 정한 사항

바꾸기 전에 클라이언트와 먼저 얘기해야 하는 것들입니다.

- FAQ 문구는 클라이언트가 쓰던 원문 그대로입니다 (오타, 표현 포함). 임의로 고치지 않습니다
- 어드민 manager 계정도 회원 개인정보 전체를 볼 수 있습니다. 의도된 설계이고, 대신 열람 기록이 감사 기록에 남습니다
- 패키지 가격은 로그인한 회원에게만 보여줍니다
- 비밀번호를 바꿔도 다른 기기 로그인은 끊지 않습니다
- 파트너십 페이지(`/partnership`)는 "Coming Soon"으로 막아 둔 상태입니다. 실제 화면은 `app/partnership/_components/partnership-client.tsx`에 그대로 있고, 다시 열 때는 `app/partnership/page.tsx`의 Coming Soon 블록을 `<PartnershipClient />`로 바꾸면 됩니다

## 8. DB

- 스키마: `prisma/schema.prisma`
- **스키마 변경 순서**
  1. `schema.prisma` 수정
  2. 로컬에서 `npx prisma migrate dev --name 변경내용`
  3. 생긴 `prisma/migrations/...` 폴더까지 커밋
  4. 배포 때 자동 적용 (`prisma migrate deploy`)
- `prisma db push`는 쓰지 마세요. 마이그레이션 기록과 실제 DB가 어긋납니다
- 칸 삭제처럼 데이터가 지워지는 변경은 운영 적용 전에 그 데이터를 백업해 두세요
- 운영 DB의 마이그레이션 기록에는 레포에 없는 예전 기록이 남아 있어서 `prisma migrate status`에 "not found locally"가 나옵니다. 정상이고 배포에는 영향이 없습니다

**알아둘 데이터 규칙**

| 대상                                    | 내용                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------- |
| `Review.location` / `Director.location` | 리뷰는 소문자(`jeju`), 작가는 첫 글자 대문자(`Jeju`)                                     |
| `Partner`                               | `name`은 관리용, `displayName`이 화면 표시용. 인스타 계정은 `PartnerInstagram`에 여러 개 |
| `PackagePartner`                        | `order`로 패키지 안 파트너 순서. 포토그래퍼는 `Director`에서 오고 항상 맨 앞             |
| `Addon`                                 | 같은 `displayName`에 가격이 다른 버전이 `name`의 "(버전 N)"으로 구분됨                   |
| `Comment`                               | 삭제해도 행은 남기고 내용만 비움 (행을 지우면 답글까지 같이 지워짐)                      |
| `AuditLog`                              | 앱에서 지울 수 없음, 어드민 계정 삭제를 막는 이유이기도 함                               |

## 9. 남은 작업

**우선 처리 권장**

- 서버 Node.js가 20입니다(지원 종료). 22 이상으로 올려야 합니다
- DB 백업을 실제로 복구해 보는 점검과 백업 실패 알림이 없습니다
- 사이트가 멈춰도 알려주는 장치가 없습니다. 무료 외부 감시 서비스(예: UptimeRobot)로 메인 주소를 감시해 두길 권합니다

**보안, 계정**

- 로그인 시도 제한 카운트가 메모리에 있어서 배포나 재시작 때 초기화됩니다
- 구글로만 가입한 계정은 비밀번호 확인 없이 비밀번호 설정, 탈퇴가 됩니다
- 이미 가입된 이메일로 가입하면 성공처럼 보이고 아무 일도 일어나지 않습니다 (가입 여부를 숨기려는 동작, 안내 문구만 개선 필요)
- 리뷰, 댓글 API 응답에 작성자 이름이 그대로 들어갑니다 (목록 화면에서는 가려서 보여줌)
- CSP에 `unsafe-inline`이 있고 HSTS 헤더가 없습니다 (`next.config.ts`)
- next-auth가 베타 버전입니다

**어드민**

- 회원 이름 검색은 구글 가입자만 됩니다 (이메일 가입자 이름은 암호화돼 있어서 DB 검색이 안 됨)
- 사진 교체, 삭제, 저장 안 한 업로드에서 R2에 쓰지 않는 파일이 남습니다. 정리 도구는 없습니다

**화면**

- Snap 페이지에서 1:1 채팅 버튼이 처음에 초록으로 보였다가 파랑으로 바뀝니다
- 검색 창, 헤더 드롭다운을 키보드로 조작할 수 없습니다

**배포**

- GitHub Actions의 `appleboy/ssh-action@master`가 버전 고정이 아닙니다
- 외래키 일부에 인덱스가 없습니다 (지금 데이터 양에서는 영향 없음)
