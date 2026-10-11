import { NextRequest, NextResponse } from 'next/server';
import { requireMaster } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { logFieldChanges } from '@/lib/audit-log';
const HAS_AUDIT_LOG_MESSAGE = '변경 기록이 남아 있는 계정이라 삭제할 수 없습니다. 대신 비활성화해 주세요.';
// 계정 활성/비활성 전환
// 끄면 로그인이 막히고(api/admin/login), 이미 로그인한 세션도 다음 요청부터 lib/admin-auth에서 막힘
export async function PATCH(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const adminId = await requireMaster(request);
    if (!adminId) {
        return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    const { id } = await params;
    // 본인을 끄지 못하게 해서, 이 버튼을 누르는 활성 master가 항상 한 명은 남게 함
    if (adminId === id) {
        return NextResponse.json({ message: 'Cannot change your own account status' }, { status: 400 });
    }
    const body = await request.json().catch(() => null);
    if (typeof body?.isActive !== 'boolean') {
        return NextResponse.json({ message: 'isActive must be a boolean' }, { status: 400 });
    }
    const before = await prisma.admin.findUnique({ where: { id }, select: { isActive: true } });
    if (!before) {
        return NextResponse.json({ message: 'Account not found' }, { status: 404 });
    }
    const after = await prisma.admin.update({
        where: { id },
        data: { isActive: body.isActive },
        select: { isActive: true },
    });
    await logFieldChanges(adminId, 'Admin', id, before, after);
    return NextResponse.json({ isActive: after.isActive });
}
export async function DELETE(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const adminId = await requireMaster(request);
    if (!adminId) {
        return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    const { id } = await params;
    if (adminId === id) {
        return NextResponse.json({ message: 'Cannot delete your own account' }, { status: 400 });
    }
    const target = await prisma.admin.findUnique({ where: { id }, select: { id: true } });
    if (!target) {
        return NextResponse.json({ message: 'Account not found' }, { status: 404 });
    }
    // AuditLog.adminId가 onDelete: Restrict라 기록이 남은 계정은 DB가 삭제를 거부함
    // 기록을 지우거나 작성자를 비우면 누가 바꿨는지 추적할 수 없어서, 이런 계정은 삭제 대신 비활성화로 처리
    const logCount = await prisma.auditLog.count({ where: { adminId: id } });
    if (logCount > 0) {
        return NextResponse.json({ message: HAS_AUDIT_LOG_MESSAGE }, { status: 409 });
    }
    try {
        await prisma.admin.delete({ where: { id } });
    }
    catch (e) {
        // 위에서 센 직후에 그 계정으로 기록이 새로 생긴 경우
        if (e instanceof Error && 'code' in e && (e as { code: string }).code === 'P2003') {
            return NextResponse.json({ message: HAS_AUDIT_LOG_MESSAGE }, { status: 409 });
        }
        throw e;
    }
    return NextResponse.json({ message: 'Account deleted' });
}
