import sharp from 'sharp';
const ALLOWED_IMAGE_MIME = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
]);
const MAX_IMAGE_SIZE = 50 * 1024 * 1024;
// 브라우저가 보내는 Content-Type만 믿으면 이미지가 아닌 파일도 이름만 바꿔서 올릴 수 있어서
// 파일 앞부분 바이트(시그니처)로 실제 형식을 한 번 더 확인
function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
    if (buffer.length < 12)
        return false;
    if (mimeType === 'image/jpeg') {
        return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === 'image/png') {
        return (buffer[0] === 0x89 &&
            buffer[1] === 0x50 &&
            buffer[2] === 0x4e &&
            buffer[3] === 0x47);
    }
    if (mimeType === 'image/webp') {
        return (buffer.toString('ascii', 0, 4) === 'RIFF' &&
            buffer.toString('ascii', 8, 12) === 'WEBP');
    }
    if (mimeType === 'image/gif') {
        const sig = buffer.toString('ascii', 0, 6);
        return sig === 'GIF87a' || sig === 'GIF89a';
    }
    return false;
}
// 픽셀 수가 비정상적으로 큰 이미지(압축 폭탄)로 서버 메모리가 터지지 않게 4000만 픽셀에서 막음
const SHARP_OPTIONS = { limitInputPixels: 40000000 } as const;
// 확대(zoom) 보기용 원본 화질 우선
export const DEFAULT_RESIZE_WIDTH = 1920;
export const DEFAULT_WEBP_QUALITY = 78;
// 갤러리 평소 노출용 실제 화면에 900px 폭 정도로 표시되므로 레티나 디스플레이
// 감안해도 1200px면 충분. originalUrl보다 훨씬 가벼운 파일을 따로 서빙하기 위함
export const WEB_RESIZE_WIDTH = 1200;
export const WEB_WEBP_QUALITY = 78;
// 히어로처럼 화면을 꽉 채우는 대표 사진만 고화질로 따로 저장 (/api/images)
export const HERO_RESIZE_WIDTH = 3840;
export const HERO_WEBP_QUALITY = 90;
// 카드 목록용, 원본을 next/image가 매번 줄이던 연산이 서버 부하의 원인이라 작은 파일을 따로 만듦
export const THUMBNAIL_RESIZE_WIDTH = 640;
export const THUMBNAIL_WEBP_QUALITY = 75;
export class ImageProcessingError extends Error {
    status: number;
    constructor(message: string, status = 400) {
        super(message);
        this.name = 'ImageProcessingError';
        this.status = status;
    }
}
const BLUR_RESIZE_WIDTH = 16;
const BLUR_WEBP_QUALITY = 40;
export async function generateBlurDataUrl(buffer: Buffer): Promise<string> {
    const blurBuf = await sharp(buffer, SHARP_OPTIONS)
        .resize(BLUR_RESIZE_WIDTH)
        .webp({ quality: BLUR_WEBP_QUALITY })
        .toBuffer();
    return `data:image/webp;base64,${blurBuf.toString('base64')}`;
}
export async function validateAndCompressImage(file: File, options: {
    resize?: number;
    quality?: number;
} = {}): Promise<Buffer> {
    const resize = options.resize ?? DEFAULT_RESIZE_WIDTH;
    const quality = options.quality ?? DEFAULT_WEBP_QUALITY;
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
        throw new ImageProcessingError('Only JPG, PNG, WEBP, GIF files are allowed');
    }
    if (file.size > MAX_IMAGE_SIZE) {
        throw new ImageProcessingError(`File size must not exceed ${MAX_IMAGE_SIZE / 1024 / 1024}MB`);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!validateMagicBytes(buffer, file.type)) {
        throw new ImageProcessingError('Invalid image file');
    }
    try {
        return await sharp(buffer, SHARP_OPTIONS)
            // 목표 폭보다 작은 사진은 늘리지 않음 (늘려도 화질은 안 좋아지고 용량만 커짐)
            .resize({ width: resize, withoutEnlargement: true })
            .webp({ quality })
            .toBuffer();
    }
    catch (e) {
        console.error('[validateAndCompressImage] sharp processing failed:', e);
        throw new ImageProcessingError('Image processing failed');
    }
}
