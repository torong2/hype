import { NextRequest, NextResponse } from 'next/server';
import { requireMaster } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { encrypt, decrypt } from '@/lib/encryption';
import { peekRateLimitLocked } from '@/lib/rate-limit';
export async function GET(request: NextRequest) {
    const adminId = await requireMaster(request);
    if (!adminId) {
        return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    const accounts = await prisma.admin.findMany({
        select: {
            id: true,
            loginId: true,
            name: true,
            phone: true,
            role: true,
            isActive: true,
            createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
    });
    const decrypted = accounts.map((u) => {
        const name = u.name ? decrypt(u.name) : null;
        return {
            id: u.id,
            loginId: u.loginId,
            name: name,
            phone: u.phone ? decrypt(u.phone) : null,
            role: u.role,
            isActive: u.isActive,
            createdAt: u.createdAt,
            locked: peekRateLimitLocked(`admin_login_account:${u.loginId}`, 10),
        };
    });
    return NextResponse.json(decrypted);
}
export async function POST(request: NextRequest) {
    const adminId = await requireMaster(request);
    if (!adminId) {
        return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    const { loginId, name, phone, role, isActive, password } = (body ?? {}) as Record<string, unknown>;
    if (typeof loginId !== 'string' || typeof name !== 'string' || typeof phone !== 'string' || typeof password !== 'string' ||
        !loginId.trim() || !name.trim() || !phone.trim() || !password) {
        return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }
    // 화면은 master/manager만 보내지만 서버가 아무 문자열이나 받고 있었음
    if (role !== 'master' && role !== 'manager') {
        return NextResponse.json({ message: 'role must be master or manager' }, { status: 400 });
    }
    // 내 비밀번호 변경(api/admin/me/password)과 같은 길이 기준
    if (password.length < 8 || password.length > 100) {
        return NextResponse.json({ message: 'Password must be 8 to 100 characters' }, { status: 400 });
    }
    if (isActive !== undefined && typeof isActive !== 'boolean') {
        return NextResponse.json({ message: 'isActive must be a boolean' }, { status: 400 });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    try {
        const created = await prisma.admin.create({
            data: {
                loginId: loginId.trim(),
                name: encrypt(name.trim()),
                phone: encrypt(phone.trim()),
                role,
                isActive,
                password: hashedPassword,
            },
        });
        // 계정을 누가 만들었는지 남김 (활성/비활성 전환도 감사기록에 남고 있음)
        await prisma.auditLog.create({
            data: { adminId, model: 'Admin', recordId: created.id, field: 'create', oldValue: null, newValue: `${created.loginId} (${created.role})` },
        }).catch((e) => console.error('[POST /api/admin/accounts] audit log failed', e));
        return NextResponse.json({ message: 'Account created successfully' }, { status: 201 });
    }
    catch (e) {
        if (e instanceof Error &&
            'code' in e &&
            (e as {
                code: string;
            }).code === 'P2002') {
            return NextResponse.json({
                message: 'Login ID already exists',
            }, { status: 409 });
        }
        return NextResponse.json({ message: 'Server Error' }, { status: 500 });
    }
}
