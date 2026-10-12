import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getAdminId } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
export async function PATCH(request: NextRequest) {
    const adminId = await getAdminId(request);
    if (!adminId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json().catch(() => null);
    const { currentPassword, newPassword } = (body ?? {}) as Record<string, unknown>;
    // 문자열이 아니면 아래 bcrypt에서 에러가 나서 먼저 400으로 막음
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
        return NextResponse.json({ error: 'Both current and new password are required.' }, { status: 400 });
    }
    if (newPassword.length < 8 || newPassword.length > 100) {
        return NextResponse.json({ error: 'New password must be 8 to 100 characters.' }, { status: 400 });
    }
    const admin = await prisma.admin.findUnique({ where: { id: adminId } });
    if (!admin) {
        return NextResponse.json({ error: 'Admin not found.' }, { status: 404 });
    }
    const isValid = await bcrypt.compare(currentPassword, admin.password);
    if (!isValid) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
    }
    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.admin.update({
        where: { id: adminId },
        data: { password: hashed },
    });
    // 비밀번호 값은 남기지 않고 바꿨다는 사실만 기록
    await prisma.auditLog.create({
        data: { adminId, model: 'Admin', recordId: adminId, field: 'password', oldValue: null, newValue: '변경됨' },
    }).catch((e) => console.error('[PATCH /api/admin/me/password] audit log failed', e));
    return NextResponse.json({ ok: true });
}
