# HYPE WEDDING

> 해외 고객을 위한 한국 웨딩·스냅 촬영 예약 플랫폼

서울·제주 웨딩/스냅 작가의 포트폴리오를 탐색하고 문의할 수 있는 B2C 플랫폼입니다. 기획부터 인증·보안·성능·인프라·운영까지 **1인 풀스택 개발**로 운영 중입니다.

- **서비스 링크**: https://hypewedding.kr
- **개발 기간**: 2025.07 ~ 운영 중
- **참여 인원**: 1명 (개인 외주)

<img src="public/screenshots/index.png" width="49%"> <img src="public/screenshots/product.png" width="49%">

---

## 주요 기능

### 손님

| 화면                            | 기능                                                                         |
| ------------------------------- | ---------------------------------------------------------------------------- |
| 홈 `/`                          | 브랜드별 히어로 이미지, 추천 작가 카드                                       |
| 상품 목록 `/wedding`, `/casual` | 지역·카테고리별 작가 카드, 패키지 썸네일                                     |
| 상품 상세 `/product/[id]`       | 작가별 갤러리·패키지·파트너·애드온 조회, **가격은 로그인 사용자에게만 노출** |
| 리뷰 `/review`                  | 리뷰 작성·댓글·대댓글(회원 세션 / 비회원 비밀번호), 국가·작가·지역 필터      |
| 매거진 `/editorial`             | 에디토리얼 콘텐츠 열람                                                       |
| 문의 `/inquiry`, `/contact`     | Google 폼 연동 문의                                                          |
| 회원가입·로그인                 | Google OAuth / 이메일+비밀번호(이메일 6자리 코드 인증), 비밀번호 재설정      |

### 관리자 (`/gatekeeper-7f3k9`)

| 화면          | 기능                                                  |
| ------------- | ----------------------------------------------------- |
| 대시보드      | GA4 방문자 통계, 상품 현황                            |
| 히어로 이미지 | 웨딩·스냅 브랜드별 이미지 업로드·삭제·순서 변경       |
| 상품          | 작가·패키지·파트너·애드온·이미지 CRUD, 노출 순서 변경 |
| 회원          | 검색·조회·엑셀 다운로드, 감사 로그                    |
| 매거진        | 에디토리얼 작성·수정·삭제(Tiptap 에디터)              |
| 계정 관리     | 어드민 계정 생성·활성/비활성, 감사 기록(AuditLog)     |

---

## 아키텍처

```
손님 브라우저
   │
Cloudflare (DNS · CDN · DDoS 방어)
   ├── hypewedding.kr ──────────▶ iwinv VPS (Ubuntu 22.04)
   │                                Nginx (443) → Next.js (PM2, :3000)
   │                                                  │
   │                              PostgreSQL 14 (같은 서버)
   └── photo.hypewedding.kr ────▶ Cloudflare R2 (이미지 CDN)
```

- Next.js App Router 단일 프로젝트로 프론트·백엔드를 함께 운영합니다.
- 이미지는 업로드 시 sharp로 압축(원본 대비 20~25%)해 Cloudflare R2에 저장하고, `photo.hypewedding.kr` 커스텀 도메인으로 CDN 엣지 캐싱합니다.
- GitHub Actions → SSH → `deploy.sh` 파이프라인으로 무중단 자동 배포합니다(빌드 실패 시 자동 롤백).

---

## 인증 구조

| 대상      | 방식                                         | 저장                  |
| --------- | -------------------------------------------- | --------------------- |
| 일반 유저 | Google OAuth / Credentials (NextAuth v5 JWT) | httpOnly 쿠키 (7일)   |
| 관리자    | 별도 Admin 테이블 ID/PW (jose JWT)           | httpOnly 쿠키 (2시간) |

- 미들웨어 단일 진입점에서 인증·CSRF Origin·온보딩 완료 여부를 라우트 패턴별로 검증합니다.
- 패키지 **가격 데이터는 페이지 props에 절대 포함하지 않고**, 세션을 서버에서 검증하는 별도 API에서만 반환합니다.

---

## 기술 스택

| 영역       | 사용 기술                                                      |
| ---------- | -------------------------------------------------------------- |
| 프레임워크 | Next.js 15 (App Router), React 19, TypeScript                  |
| 스타일링   | Tailwind CSS 4, shadcn/ui                                      |
| ORM · DB   | Prisma 7, PostgreSQL 14                                        |
| 인증       | NextAuth v5 (유저), jose JWT httpOnly 쿠키 (관리자)            |
| 이미지     | sharp (서버사이드 압축·리사이즈), Cloudflare R2 (스토리지·CDN) |
| 메일       | Resend                                                         |
| 통계       | Google Analytics 4, GA Data API                                |
| 인프라     | iwinv VPS, Nginx, PM2, Docker, GitHub Actions                  |
| 테스트     | Vitest (단위), Playwright (E2E), k6 (부하)                     |

---

## 데이터 모델

```mermaid
erDiagram
    %% 상품 도메인
    Product ||--o{ ProductImage : ""
    Product ||--o{ ProductDirector : ""
    Director ||--o{ ProductDirector : ""
    Director ||--|{ Package : ""
    Package ||--o{ PackageImage : ""
    Package ||--o{ PackageAddon : ""
    Package ||--o{ PackageInclusion : ""
    Package ||--o{ PackagePartner : ""
    Addon ||--o{ PackageAddon : ""
    Inclusion ||--o{ PackageInclusion : ""
    Partner ||--o{ PackagePartner : ""
    Partner ||--o{ PartnerInstagram : ""

    %% 유저·인증 도메인
    User ||--o{ Account : ""
    User ||--o{ Session : ""
    User ||--o{ PasswordResetToken : ""
    User ||--o{ Review : ""
    User ||--o{ Comment : ""
    User ||--o{ Notification : ""

    %% 리뷰 도메인
    Review }o--o| Director : ""
    Review ||--o{ Comment : ""
    Review ||--o{ ReviewImage : ""
    Review ||--o{ Notification : ""
    Comment ||--o{ Comment : "대댓글"
    Comment ||--o{ Notification : ""

    %% 매거진
    Magazine ||--o{ MagazineImage : ""

    %% 어드민
    Admin ||--o{ AuditLog : ""

    %% 사이트 설정·인증 토큰 (관계 없는 독립 테이블)
    SiteConfig {
      int id PK
      varchar key UK
      varchar value
    }
    HeroImage {
      int id PK
      varchar url
      varchar link
      varchar tagline
      int order
    }
    VerificationToken {
      varchar identifier
      varchar token UK
      datetime expires
    }
    EmailVerification {
      cuid id PK
      varchar email UK
      varchar token UK
      boolean verified
      datetime expires
    }

    %% 상품
    Product {
      int id PK
      varchar section
      varchar title
      varchar imageUrl
      varchar blurDataUrl
      int order
    }
    ProductImage {
      int id PK
      int productId FK
      varchar url
      varchar thumbUrl
      varchar blurDataUrl
      int order
    }
    Director {
      int id PK
      varchar number "#1-1 등"
      varchar name
      varchar location "Jeju | Seoul"
      varchar category "wedding | snap"
      varchar instagram
      int order
    }
    ProductDirector {
      int productId FK
      int directorId FK
    }
    Package {
      int id PK
      int directorId FK
      varchar name
      varchar subtitle
      int priceSNS "로그인 사용자만"
      int priceNoSNS
      boolean isSinglePrice
      varchar shootingTime
      varchar locations
      int retouched
      int order
    }
    PackageImage {
      int id PK
      int packageId FK
      varchar webUrl "압축본"
      varchar originalUrl "원본"
      varchar thumbUrl
      varchar blurDataUrl
      int order
    }
    Addon {
      int id PK
      varchar name
      varchar displayName
      int price
      varchar desc
      int order
    }
    PackageAddon {
      int packageId FK
      int addonId FK
      int order
    }
    Inclusion {
      int id PK
      varchar name
      int order
    }
    PackageInclusion {
      int packageId FK
      int inclusionId FK
      int order
    }
    Partner {
      int id PK
      varchar role "hmu|dress|suit|bouquet"
      varchar name
      varchar displayName
      int order
    }
    PartnerInstagram {
      int id PK
      int partnerId FK
      varchar handle
      int order
    }
    PackagePartner {
      int packageId FK
      int partnerId FK
      int order
    }

    %% 유저·인증
    User {
      cuid id PK
      varchar email UK
      varchar password
      varchar name
      varchar role "user | master"
      boolean isOnboarded
      varchar country
    }
    Account {
      cuid id PK
      varchar userId FK
      varchar provider
      varchar providerAccountId
    }
    Session {
      cuid id PK
      varchar sessionToken UK
      varchar userId FK
      datetime expires
    }
    PasswordResetToken {
      cuid id PK
      varchar userId FK
      varchar token UK
      boolean used
      datetime expires
    }

    %% 리뷰
    Review {
      int id PK
      varchar userId FK
      int directorId FK
      varchar productType "wedding | snap"
      varchar country
      varchar location "jeju | seoul"
      int rating
      boolean isFeatured
      varchar password "비회원 전용"
    }
    ReviewImage {
      int id PK
      int reviewId FK
      varchar url
      int order
    }
    Comment {
      int id PK
      int reviewId FK
      varchar userId FK
      int parentId FK "대댓글"
      varchar authorName
      varchar password "비회원 전용"
      datetime deletedAt "soft delete"
    }
    Notification {
      int id PK
      varchar userId FK
      varchar type "comment | reply"
      int reviewId FK
      int commentId FK
      boolean isRead
    }

    %% 매거진
    Magazine {
      int id PK
      varchar title
      text content
      boolean published
      boolean isPinned
    }
    MagazineImage {
      int id PK
      int magazineId FK
      varchar url
      int order
    }

    %% 어드민
    Admin {
      cuid id PK
      varchar loginId UK
      varchar password
      varchar name
      varchar role "staff | master"
      boolean isActive
    }
    AuditLog {
      int id PK
      varchar adminId FK
      varchar model "예: Product"
      varchar recordId
      varchar field
      varchar oldValue
      varchar newValue
    }
```

---

## 폴더 구조

```text
hypepig/
├─ app/                      페이지 · API 라우트 (App Router)
│  ├─ (public)/              홈, 상품 목록·상세, 리뷰, 매거진, 문의
│  ├─ gatekeeper-7f3k9/      관리자 대시보드 (난독화된 경로)
│  └─ api/                   REST API 엔드포인트
├─ components/               공용 UI 컴포넌트
│  └─ admin/                 관리자 전용 컴포넌트
├─ lib/                      공용 로직 (인증·암호화·이미지·R2·메일·검증)
│  └─ admin/                 관리자 상품 저장 로직
├─ prisma/                   스키마, 마이그레이션, seed
├─ deploy/                   배포·백업·점검 모드 스크립트, Nginx 설정
├─ monitoring/               k6 부하 테스트, Prometheus·Grafana 설정
└─ docs/                     HANDOFF, 코드 리뷰, 타이포그래피 규칙
```

---

## 주요 트러블슈팅

<details>
<summary>1. 이미지 많은 페이지가 캐시가 비어있을 때마다 10&#126;50초씩 걸림</summary>

**문제** 썸네일이 많은 페이지에서 아직 한 번도 요청된 적 없는 이미지들이 Network 탭 기준 10&#126;50초씩 걸림. Cloudflare 캐시가 `HIT`인 이미지는 빠른데, 콜드 상태인 이미지만 극단적으로 느렸음.

**원인** 두 가지가 겹쳐 있었음. 첫째, 업로드 시점 sharp 압축 기본값이 `3840px / quality 92`로 설정돼 있어 썸네일용 이미지도 파일당 약 1MB가 넘는 경우가 흔했음. 둘째, `next/image`가 요청마다 그 원본을 RAM 1.9GB짜리 소형 VPS에서 sharp로 리사이즈하는데, 캐시가 없는 상태에서 여러 장이 동시에 요청되면 서버가 감당하지 못해 요청들이 줄줄이 밀렸음.

**해결** `images.unoptimized: true`(서버 리사이즈 생략)를 시도했으나 반응형 srcset이 사라져 전송량이 오히려 늘었음. 되돌리고 대신 **업로드 시점 압축 기본값을 낮추는** 방향으로 전환(`3840px/q92` → `1920px/q78`, 히어로 대표 이미지는 파일명 접두사로 구분해 고화질 유지). 이미 업로드된 기존 이미지는 `scripts/recompress-images.ts`로 일괄 재처리해 원본 대비 용량을 75&#126;80% 절감(예: 629KB → 147KB).

**후속** 배포 직후 콜드 미스를 줄이기 위해 `scripts/warm-image-cache.ts`로 DB의 모든 이미지 URL을 `/_next/image` 경로로 미리 요청해 캐시를 워밍. 다만 `next/image`의 `deviceSizes`(640&#126;3840px 8단계) × `Vary: Accept` × Cloudflare PoP 분산 구조상 모든 조합을 사전에 커버하는 건 불가능하다고 판단, 웜업 스크립트는 "콜드 미스 확률을 낮추는 보조 수단"으로 목표를 재설정. 근본 문제(10&#126;50초 극단 지연)는 압축 최적화로 이미 해소된 상태.

|         | 압축 설정                  | 콜드 캐시 응답 |
| ------- | -------------------------- | -------------- |
| 개선 전 | 3840px / q92 (약 1MB/장)   | 10&#126;50s    |
| 최종    | 1920px / q78 (약 150KB/장) | 정상 범위      |

</details>

<details>
<summary>2. 탭 전환할 때마다 갤러리 이미지가 매번 다시 다운로드됨</summary>

**문제** 상품 상세 페이지에서 작가·패키지 탭을 전환할 때마다 갤러리 이미지가 매번 새로 로딩됨. 같은 이미지를 다시 봐도 캐시가 전혀 안 되는 것처럼 동작.

**원인** `curl -I`로 응답 헤더를 직접 확인하니 R2 업로드 코드(`uploadToR2`)가 `PutObjectCommand`에 `Cache-Control` 헤더를 설정하지 않고 있었음. 브라우저도 Cloudflare 엣지도 캐싱할 근거가 없어 매 요청이 R2까지 왕복하는 구조. 기존에 설정해둔 Cloudflare Cache Rule은 `/_next/image*` 경로에만 적용되는 규칙이라, R2 커스텀 도메인(`photo.hypewedding.kr`)에서 직접 서빙되는 이미지에는 처음부터 적용 대상이 아니었음.

**해결** `PutObjectCommand`에 `CacheControl: 'public, max-age=31536000, immutable'` 추가. 업로드 파일명에 매번 랜덤 UUID가 붙어 URL이 절대 재사용되지 않으므로 1년 캐싱해도 stale 문제가 없음. 이미 업로드된 기존 이미지 2,441개는 `CopyObjectCommand(MetadataDirective: REPLACE)`로 파일 재업로드 없이 메타데이터만 일괄 갱신하는 스크립트로 처리.

**성과** Playwright Resource Timing API로 프로덕션 실측.

| 방문                    | 이미지 로딩 시간                  |
| ----------------------- | --------------------------------- |
| 1차 방문 (콜드)         | 341&#126;1393ms                   |
| 2차 방문 (캐시 적용 후) | **0ms** (네트워크 요청 자체 없음) |

</details>

<details>
<summary>3. 로그인 여부와 무관하게 가격 데이터가 노출될 뻔한 보안 취약점</summary>

**문제** 상품 상세 페이지를 ISR(60초 캐싱)로 전환하는 과정에서, 로그인 사용자에게만 노출돼야 하는 패키지 가격을 서버 컴포넌트가 그대로 client component props로 넘기고 있었음. ISR 페이지는 첫 요청 시 렌더링된 응답을 캐시해 모든 방문자에게 동일하게 내려주기 때문에, 화면에서만 가격을 숨겨도 실제 금액은 이미 응답에 포함돼 페이지 소스에서 누구나 확인 가능한 상태였음.

**해결** 가격 필드는 페이지 props에서 항상 마스킹하고, 실제 금액은 세션을 서버에서 검증하는 별도 API에서만 반환하도록 데이터 흐름을 분리. "화면에서 숨기기"와 "서버가 안 보내기"는 다른 문제라는 걸 배포 전에 자체 발견해 사전 차단.

**성과** 보안 취약점 배포 전 차단, ISR 캐싱은 그대로 유지해 성능 저하 없음

</details>

<details>
<summary>4. 성능 저하 원인을 실측 없이 코드 탓으로 넘겨짚지 않고 지표로 추적</summary>

**문제** 배포 후 페이지 로딩이 눈에 띄게 느려짐. "코드가 나빠졌나"로 바로 결론짓지 않고 무엇이 실제로 느린지부터 측정.

**원인** 전 페이지에 `force-dynamic`이 걸려 매 요청마다 DB 왕복 발생 + 콜드스타트가 겹침.

**해결** 세션에 의존하지 않는 페이지는 ISR로 전환하고 로그인 의존 UI만 클라이언트 컴포넌트로 분리. 운영 비용 절감을 위해 선택한 국내 저가 클라우드 iwinv에 DB와 앱을 함께 올려 Docker + PM2 + Nginx로 셀프호스팅.

**성과** k6 + Prometheus + Grafana로 부하테스트 측정.

| 항목                   | 개선 전    | 개선 후        |
| ---------------------- | ---------- | -------------- |
| p95 응답시간           | 37.24s     | **1.97s**      |
| 처리량                 | 2.18 req/s | **32.8 req/s** |
| 회원가입 네트워크 왕복 | 3회        | **2회**        |
| 업로드 이미지 용량     | 100%       | **20&#126;25%** |

</details>

<details>
<summary>5. Tailwind CSS Cascade Layer 스펙 미숙지로 전체 유틸리티 클래스가 조용히 무효화됨</summary>

**문제** 관리자 페이지 안에서만 Tailwind의 padding/margin 유틸리티 클래스가 전혀 적용되지 않는 미스터리한 버그 발견. 개발자 도구로 스타일을 아무리 확인해도 해당 클래스 자체가 "존재하지 않는 것처럼" 동작.

**원인** 관리자 레이아웃에 넣어둔 `<style>` 태그의 `* { margin: 0; padding: 0; }` 리셋이 Tailwind의 `@layer` 밖(unlayered)에 있었음. CSS Cascade Layers 스펙상 unlayered 스타일은 어떤 `@layer` 스타일보다도 항상 우선순위가 높기 때문에, 이미 Tailwind Preflight가 같은 리셋을 layer 안에서 제공하고 있었음에도 이 중복 리셋 한 줄이 모든 유틸리티 클래스를 무력화시키고 있었음.

**해결** 중복 리셋 라인 제거. CSS 명세 레벨의 원인을 파악해야 풀리는 케이스였음.

</details>

<details>
<summary>6. 여러 이미지를 한 번에 업로드하면 첫 파일만 남고 나머지가 사라지는 버그</summary>

**문제** 관리자 상품등록 화면에서 이미지 3장을 동시에 선택해 업로드하면 최종적으로 1장만 남는 현상.

**원인** 업로드 루프 안에서 "업로드 중" placeholder를 추가하는 코드가 React 클로저에 캡처된 오래된 state를 읽고 있어서, 파일마다 반복 실행되는 동안 나중 파일의 placeholder 추가가 앞선 파일의 추가분을 통째로 덮어쓰고 있었음. 비동기 루프 안에서 배열 상태를 갱신할 때 "지금 시점의 최신 상태"와 "클로저가 기억하는 상태"가 다를 수 있다는 케이스.

**해결** `setState(prev => ...)` 함수형 업데이트로 전환해 항상 최신 상태 기준으로 병합. 이미지 3장 동시 업로드 후 전부 정상 표시되는 것까지 재현·검증.

</details>

<details>
<summary>7. 노출 순서와 표시 번호가 서로 다른 소스에 저장돼 순서를 바꿔도 번호가 안 따라가던 구조적 결함</summary>

**문제** 관리자가 상품 노출 순서를 ▲▼ 버튼으로 바꿔도, 유저 페이지에 표시되는 "PHOTOGRAPHER JEJU 05" 같은 번호 배지는 그대로 남아 실제 목록 위치와 어긋남.

**원인** 순서는 `Product.order` 필드가, 표시 번호는 `Director.number`라는 완전히 별개의 필드가 담당하고 있었는데, 순서 변경 로직이 `order`만 갱신하고 `number`는 건드리지 않는 구조였음.

**해결** 순서 변경 API에서 `order`가 바뀌면 서버가 작가 번호를 새 위치 기준으로 자동 재계산하도록 로직 추가. 실제 DB와 유저 페이지 양쪽에서 번호가 정확히 갱신되는 것 확인 후 반영.

</details>

<details>
<summary>8. 로컬 DB 권한 제약으로 막힌 Prisma 마이그레이션을 안전하게 우회</summary>

**문제** 스키마에 컬럼을 추가하고 `prisma migrate dev`를 실행하니 "shadow database를 만들 권한이 없다"는 에러로 마이그레이션 자체가 막힘.

**원인** 로컬 DB 유저에게 `CREATEDB` 권한이 없어, Prisma가 마이그레이션 검증용으로 임시 생성하는 shadow DB를 만들지 못하는 상황.

**해결** 직접 `ALTER TABLE`을 실행해 스키마를 먼저 맞추고, 동일한 내용의 마이그레이션 파일을 수동으로 작성한 뒤 `prisma migrate resolve --applied`로 마이그레이션 히스토리를 정합성 있게 동기화. 프로덕션 배포 시에도 같은 마이그레이션 파일이 정상 적용되는 것까지 확인.

</details>

---

## 로컬 실행

```bash
npm install
npm run dev        # http://localhost:3000
npm run test       # vitest
npx tsc --noEmit   # 타입 체크
npm run lint       # eslint
```
