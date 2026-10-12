#!/bin/bash
# 배포 스크립트, 서버의 /root/hypepig에서 실행 (GitHub Actions가 git pull 후 이 파일을 호출함)
#
# 순서: 의존성 설치 → 빌드 → DB 마이그레이션 → 새 결과물 조립 → 교체 후 재시작 → 응답 확인
# 실행 중인 앱은 /root/hypepig-live에서 돌고 있어서 빌드나 마이그레이션이 실패해도 사이트는 이전 버전으로 계속 돌아감
# 점검 모드는 폴더를 바꾸고 재시작하는 몇 초 동안만 켬 (예전엔 빌드 3~4분 내내 켜져 있었음)
set -euo pipefail

REPO=/root/hypepig
LIVE=/root/hypepig-live
NEW=/root/hypepig-new
PREV=/root/hypepig-prev

cd "$REPO"

# GitHub Actions와 손으로 돌린 배포가 겹치지 않게 막음
exec 9>/tmp/hypepig-deploy.lock
if ! flock -n 9; then
  echo "다른 배포가 진행 중이라 중단"
  exit 1
fi

echo "1) 의존성 설치"
npm install

echo "2) 빌드"
NODE_OPTIONS="--max-old-space-size=3072" npm run build

echo "3) DB 마이그레이션"
# prisma/migrations 중 아직 적용 안 된 것만 실행함, 적용할 게 없으면 아무것도 안 함
# 빌드가 성공한 뒤에 돌려서, 빌드 실패로 끝난 배포가 DB만 바꿔놓는 일이 없게 함
npx prisma migrate deploy

echo "4) 새 결과물 조립"
rm -rf "$NEW"
cp -r .next/standalone "$NEW"
cp -r .next/static "$NEW/.next/static"
cp -r public "$NEW/public"
cp .env "$NEW/.env"
# next/image가 줄여둔 이미지 캐시를 넘겨받아서 배포 직후에도 이미지가 다시 만들어지지 않게 함
if [ -d "$LIVE/.next/cache/images" ]; then
  mkdir -p "$NEW/.next/cache"
  cp -r "$LIVE/.next/cache/images" "$NEW/.next/cache/images"
fi

echo "5) 교체 후 재시작"
# 여기서부터 중간에 실패해도 점검 모드는 반드시 끄도록 함
trap 'bash "$REPO/deploy/maintenance-off.sh"' EXIT
bash deploy/maintenance-on.sh
rm -rf "$PREV"
mv "$LIVE" "$PREV"
mv "$NEW" "$LIVE"
pm2 restart hypepig

echo "6) 응답 확인"
ok=0
for _ in $(seq 1 30); do
  if curl -sf -o /dev/null --max-time 10 http://127.0.0.1:3000/; then
    ok=1
    break
  fi
  sleep 1
done

if [ "$ok" -ne 1 ]; then
  echo "새 버전이 30초 안에 응답하지 않아 이전 버전으로 되돌림"
  # 마이그레이션은 되돌리지 않음 (보통 칸 추가라 이전 코드도 그대로 동작함)
  rm -rf "$LIVE.failed"
  mv "$LIVE" "$LIVE.failed"
  mv "$PREV" "$LIVE"
  pm2 restart hypepig
  exit 1
fi

pm2 save
echo "배포 완료"
