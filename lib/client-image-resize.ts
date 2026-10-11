'use client';
// 업로드 전에 브라우저 canvas로 먼저 줄여서 업로드 시간을 줄임
// 서버(sharp)에서 다시 검증하고 압축하니까 여기서는 1차로 크기만 줄이는 역할
export async function resizeImageFile(file: File, maxDimension = 3840, quality = 0.92): Promise<File> {
    // gif는 canvas를 거치면 첫 프레임만 남아서 원본 그대로 보냄
    if (!file.type.startsWith('image/') || file.type === 'image/gif')
        return file;
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap)
        return file;
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    if (scale === 1) {
        bitmap.close?.();
        return file;
    }
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob)
        return file;
    const newName = file.name.replace(/\.\w+$/, '') + '.jpg';
    return new File([blob], newName, { type: 'image/jpeg' });
}
