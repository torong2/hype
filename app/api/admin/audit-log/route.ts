import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@/app/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { getAdminId } from '@/lib/admin-auth';
import { decrypt } from '@/lib/encryption';
// Admin.name은 암호화돼 있어서 복호화해서 내려줌, 실패하면 이름만 비우고 화면은 loginId로 표시
function safeDecrypt(value: string): string | null {
    try {
        return decrypt(value);
    }
    catch {
        return null;
    }
}
// 화면에서 고르는 날짜(YYYY-MM-DD)는 한국 날짜라 한국 0시로 바꿈 (그냥 new Date()하면 UTC 0시 = 한국 오전 9시라 9시간이 어긋났음)
function kstDate(value: string): Date {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00+09:00`) : new Date(value);
}
// 조회 전용, 삭제 API는 일부러 안 만듦 변경 기록을 앱에서는 지울 수 없게
export async function GET(request: NextRequest) {
    const adminId = await getAdminId(request);
    if (!adminId)
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const model = searchParams.get('model');
    const recordId = searchParams.get('recordId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const q = searchParams.get('q')?.trim();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const pageSize = Math.min(200, Math.max(1, Number(searchParams.get('pageSize')) || 50));
    const where: Prisma.AuditLogWhereInput = {
        ...(model && { model }),
        ...(recordId && { recordId }),
        ...((from || to) && {
            createdAt: {
                ...(from && { gte: kstDate(from) }),
                // to가 날짜만 오면 그날 0시까지만 잡혀서, 그날 끝까지 포함되게 다음날 0시 미만으로 조회
                ...(to && { lt: new Date(kstDate(to).getTime() + 24 * 60 * 60 * 1000) }),
            },
        }),
        ...(q && {
            OR: [
                { field: { contains: q, mode: 'insensitive' } },
                { model: { contains: q, mode: 'insensitive' } },
                { recordId: { contains: q, mode: 'insensitive' } },
                { oldValue: { contains: q, mode: 'insensitive' } },
                { newValue: { contains: q, mode: 'insensitive' } },
                // 어드민 이름은 암호문이라 DB에서 글자로 찾을 수 없어서 loginId로만 검색
                { admin: { loginId: { contains: q, mode: 'insensitive' } } },
            ],
        }),
    };
    try {
        const [logs, total] = await Promise.all([
            prisma.auditLog.findMany({
                where,
                include: { admin: { select: { name: true, loginId: true } } },
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.auditLog.count({ where }),
        ]);
        const decrypted = logs.map((log) => ({
            ...log,
            admin: { loginId: log.admin.loginId, name: safeDecrypt(log.admin.name) },
        }));
        return NextResponse.json({ logs: decrypted, total, page, pageSize });
    }
    catch (e) {
        console.error('[GET /api/admin/audit-log]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
