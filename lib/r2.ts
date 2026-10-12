import { DeleteObjectCommand, S3Client, PutObjectCommand, } from '@aws-sdk/client-s3';
const { R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env;
if (!R2_ENDPOINT || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
    throw new Error('R2 environment variables are not configured');
}
const s3Client = new S3Client({
    region: 'auto',
    endpoint: R2_ENDPOINT,
    credentials: {
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
});
let R2_PUBLIC_URL = (process.env.R2_PUBLIC_URL ||
    process.env.R2_PUBLIC_BASE_URL ||
    '').trim();
if (R2_PUBLIC_URL) {
    if (!R2_PUBLIC_URL.startsWith('http')) {
        R2_PUBLIC_URL = `https://${R2_PUBLIC_URL}`;
    }
    R2_PUBLIC_URL = R2_PUBLIC_URL.replace(/\/$/, '');
}
// 우리 R2 공개 주소로 시작하는 URL인지
// 매거진 대표 이미지처럼 클라이언트가 보낸 주소를 저장했다가 나중에 R2에서 그 파일을 지우는 곳은,
// 아무 주소나 받으면 같은 버킷의 다른 파일을 지우게 만들 수 있어서 이걸로 먼저 확인함
export function isR2PublicUrl(url: string): boolean {
    return !!R2_PUBLIC_URL && url.startsWith(`${R2_PUBLIC_URL}/`);
}
export const uploadToR2 = async (urlOrKey: string, buffer: Buffer) => {
    if (!urlOrKey)
        return;
    let key = urlOrKey;
    if (key.startsWith('/'))
        key = key.slice(1);
    const commend = new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: 'image/webp',
        // 업로드 파일명에 매번 랜덤 UUID가 붙어 URL이 절대 재사용되지 않으므로,
        // 오래(1년) 캐싱해도 내용이 바뀐 뒤 옛 버전이 보이는 문제가 생기지 않음
        CacheControl: 'public, max-age=31536000, immutable',
    });
    await s3Client.send(commend);
};
export const deleteFileFromR2 = async (urlOrKey: string) => {
    if (!urlOrKey)
        return;
    let key = urlOrKey;
    // 공개 도메인이 r2.dev에서 커스텀 도메인으로 바뀌어도 예전 주소로 저장된 파일까지 지울 수 있게
    // 호스트는 무시하고 경로만 키로 씀
    if (key.startsWith('http')) {
        try {
            key = new URL(key).pathname.replace(/^\//, '');
        }
        catch {
        }
    }
    const command = new DeleteObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
    });
    await s3Client.send(command);
};
