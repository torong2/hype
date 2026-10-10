import { NextRequest, NextResponse } from 'next/server';
import { getAdminId } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { decrypt } from '@/lib/encryption';
// 한 명의 값이 깨져 있어도(키 변경 전 데이터 등) 목록 전체가 500이 나지 않도록 해당 필드만 비움
function safeDecrypt(value: string | null, userId: string, field: string): string | null {
    if (!value)
        return null;
    try {
        return decrypt(value);
    }
    catch {
        console.error(`[GET /api/admin/users] decrypt failed: user=${userId} field=${field}`);
        return null;
    }
}
export async function GET(request: NextRequest) {
    const adminId = await getAdminId(request);
    if (!adminId) {
        return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    const q = request.nextUrl.searchParams.get('q') ?? '';
    const users = await prisma.user.findMany({
        where: q
            ? {
                OR: [
                    { email: { contains: q, mode: 'insensitive' } },
                    { name: { contains: q, mode: 'insensitive' } },
                ],
            }
            : undefined,
        select: {
            id: true,
            email: true,
            name: true,
            firstName: true,
            middleName: true,
            lastName: true,
            gender: true,
            country: true,
            phone: true,
            phoneCountryCode: true,
            birthYear: true,
            birthMonth: true,
            birthDay: true,
            createdAt: true,
            accounts: {
                select: {
                    provider: true,
                },
            },
        },
        orderBy: { createdAt: 'desc' },
    });
    const decrypted = users.map((u) => {
        const firstName = safeDecrypt(u.firstName, u.id, 'firstName');
        const middleName = safeDecrypt(u.middleName, u.id, 'middleName');
        const lastName = safeDecrypt(u.lastName, u.id, 'lastName');
        const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ') ||
            u.name ||
            null;
        return {
            id: u.id,
            email: u.email,
            name: fullName,
            gender: u.gender,
            country: u.country,
            phone: safeDecrypt(u.phone, u.id, 'phone'),
            phoneCountryCode: u.phoneCountryCode,
            birthYear: safeDecrypt(u.birthYear, u.id, 'birthYear'),
            birthMonth: safeDecrypt(u.birthMonth, u.id, 'birthMonth'),
            birthDay: safeDecrypt(u.birthDay, u.id, 'birthDay'),
            createdAt: u.createdAt,
            provider: u.accounts[0]?.provider ?? 'credentials',
        };
    });
    // 회원 개인정보 열람 기록 — 기록 실패로 어드민 업무가 막히지 않도록 에러만 남기고 응답은 계속
    try {
        await prisma.auditLog.create({
            data: {
                adminId,
                model: 'User',
                recordId: 'list',
                field: 'view',
                newValue: `${q ? `검색어 "${q}"` : '전체'} · ${decrypted.length}명 조회`,
            },
        });
    }
    catch (e) {
        console.error('[GET /api/admin/users] audit log failed:', e);
    }
    return NextResponse.json(decrypted);
}
