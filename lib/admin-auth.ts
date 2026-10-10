import { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
interface AdminPayload {
    id: string;
    role: string;
}
async function getAdminAuth(request: NextRequest): Promise<AdminPayload | null> {
    const token = request.cookies.get('admin_token')?.value;
    if (!token)
        return null;
    try {
        const secret = new TextEncoder().encode(process.env.ADMIN_JWT_SECRET!);
        const { payload } = await jwtVerify(token, secret);
        const id = typeof payload.id === 'string' ? payload.id : null;
        if (!id)
            return null;
        // 토큰이 유효해도 그 사이 계정이 삭제·비활성화됐거나 role이 바뀌었을 수 있어서 DB 기준으로 판단
        const admin = await prisma.admin.findUnique({
            where: { id },
            select: { role: true, isActive: true },
        });
        if (!admin || !admin.isActive)
            return null;
        return { id, role: admin.role };
    }
    catch {
        return null;
    }
}
export async function getAdminId(request: NextRequest): Promise<string | null> {
    const auth = await getAdminAuth(request);
    return auth?.id ?? null;
}
export async function requireMaster(request: NextRequest): Promise<string | null> {
    const auth = await getAdminAuth(request);
    if (!auth || auth.role !== 'master')
        return null;
    return auth.id;
}
