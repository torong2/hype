import { Resend } from 'resend';

// RESEND_FROM_EMAIL이 없으면 Resend 테스트 주소(onboarding@resend.dev)로 나가는데,
// 이 주소는 Resend 계정 주인 메일로만 보낼 수 있어서 운영에서는 인증된 도메인 주소를 꼭 넣어야 함
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL ?? 'HYPE WEDDING <onboarding@resend.dev>';

let client: Resend | null = null;
function getClient(): Resend | null {
    if (!process.env.RESEND_API_KEY) return null;
    if (!client) client = new Resend(process.env.RESEND_API_KEY);
    return client;
}

export async function sendEmail(to: string, subject: string, html: string) {
    const resend = getClient();
    // 키가 없으면(로컬 등) 보내지 않고 로그만 남김, 인증 코드는 DB의 EmailVerification.token에서 확인 가능
    if (!resend) {
        console.warn(`[resend] RESEND_API_KEY not set, skipping email to ${to}: ${subject}`);
        return;
    }
    const { error } = await resend.emails.send({ from: FROM_EMAIL, to, subject, html });
    if (error) {
        console.error('[resend] send failed:', error);
        throw new Error('Failed to send email');
    }
}
