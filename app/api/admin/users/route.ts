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
    const { searchParams } = request.nextUrl;
    const q = searchParams.get('q') ?? '';
    // 엑셀 다운로드는 검색 결과 전체가 필요해서 페이지 없이 한 번에 조회
    const isExport = searchParams.get('export') === '1';
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const pageSize = Math.min(200, Math.max(1, Number(searchParams.get('pageSize')) || 50));
    const where = q
        ? {
            OR: [
                { email: { contains: q, mode: 'insensitive' as const } },
                { name: { contains: q, mode: 'insensitive' as const } },
            ],
        }
        : undefined;
    const [users, total] = await Promise.all([prisma.user.findMany({
        where,
        ...(!isExport && { skip: (page - 1) * pageSize, take: pageSize }),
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
        // 가입 시각이 같은 회원이 있어도 페이지 경계에서 순서가 흔들리지 않도록 id로 한 번 더 정렬
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    }), prisma.user.count({ where })]);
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
                field: isExport ? 'export' : 'view',
                newValue: isExport
                    ? `${q ? `검색어 "${q}"` : '전체'} · ${decrypted.length}명 엑셀 다운로드`
                    : `${q ? `검색어 "${q}"` : '전체'} · ${page}페이지 ${decrypted.length}명 조회 (총 ${total}명)`,
            },
        });
    }
    catch (e) {
        console.error('[GET /api/admin/users] audit log failed:', e);
    }
    return NextResponse.json({ users: decrypted, total, page, pageSize });
}
