// PM2 실행 설정 (서버에서 pm2 start deploy/ecosystem.config.cjs 로 등록)
// 앱은 빌드 폴더(.next/standalone)가 아니라 따로 복사해 둔 /root/hypepig-live에서 실행함
// 빌드가 .next를 지우고 다시 만드는 동안에도 돌고 있는 앱이 영향을 안 받게 하려는 것 (deploy/deploy.sh 참고)
module.exports = {
  apps: [
    {
      name: 'hypepig',
      script: 'server.js',
      cwd: '/root/hypepig-live',
    },
  ],
};
