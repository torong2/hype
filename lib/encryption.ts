import crypto from 'crypto';
const ALGORITHM = 'aes-256-gcm';
function getKey(): Buffer {
    return Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
}
// 회원 이름, 전화번호, 생년월일 등 개인정보 칼럼 암호화용
// 저장 형식은 base64(IV 12바이트 + authTag 16바이트 + 암호문)
// ENCRYPTION_KEY가 바뀌면 기존 데이터를 복호화할 수 없어서 서버를 옮겨도 키는 그대로 가져가야 함
export function encrypt(text: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
    const encrypted = Buffer.concat([
        cipher.update(text, 'utf8'),
        cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return Buffer.concat([iv, authTag, encrypted]).toString('base64');
}
export function decrypt(data: string): string {
    const buf = Buffer.from(data, 'base64');
    const iv = buf.subarray(0, 12);
    const authTag = buf.subarray(12, 28);
    const encrypted = buf.subarray(28);
    const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
    ]);
    return decrypted.toString('utf8');
}
