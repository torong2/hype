import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { badRequest } from '@/lib/api-errors';

// signup과 같은 규칙 (api/auth/signup 주석 참고)
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export async function POST(request: NextRequest) {
    const ip = getClientIp(request);
    if (!checkRateLimit(`reset-password:${ip}`, 10, 10 * 60 * 1000)) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    let body: unknown;
    try {
        body = await request.json();
    }
    catch {
        return badRequest('auth/reset-password', 'Invalid JSON body');
    }
    const b = body as Record<string, unknown>;
    if (typeof b.token !== 'string' || !b.token) {
        return badRequest('auth/reset-password', 'token is required');
    }
    if (typeof b.password !== 'string' || !PASSWORD_RULE.test(b.password)) {
        return badRequest('auth/reset-password', 'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character');
    }
    const record = await prisma.passwordResetToken.findUnique({ where: { token: b.token } });
    if (!record || record.used || record.expires < new Date()) {
        return badRequest('auth/reset-password', 'This reset link is invalid or has expired');
    }
    const hashedPassword = await bcrypt.hash(b.password, 12);
    // 위의 used 확인과 실제 사용 처리 사이에 같은 링크로 요청이 동시에 오면 둘 다 통과할 수 있어서,
    // used가 false일 때만 true로 바꾸고 바뀐 줄이 있을 때만 비밀번호를 바꿈
    const applied = await prisma.$transaction(async (tx) => {
        const marked = await tx.passwordResetToken.updateMany({
            where: { id: record.id, used: false },
            data: { used: true },
        });
        if (marked.count !== 1)
            return false;
        await tx.user.update({
            where: { id: record.userId },
            data: { password: hashedPassword },
        });
        return true;
    });
    if (!applied) {
        return badRequest('auth/reset-password', 'This reset link is invalid or has expired');
    }
    return NextResponse.json({ ok: true });
}
