import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAdminId } from '@/lib/admin-auth';
import { logFieldChanges } from '@/lib/audit-log';
import { renumberDirectors } from '@/lib/admin/product-full-service';
export async function PATCH(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const adminId = await getAdminId(request);
    if (!adminId)
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;
    const productId = Number(id);
    if (!Number.isFinite(productId))
        return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    const body = await request.json().catch(() => null);
    if (!body)
        return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    const { title, imageUrl, order } = body as Record<string, unknown>;
    try {
        const before = await prisma.product.findUnique({ where: { id: productId } });
        const product = await prisma.product.update({
            where: { id: productId },
            data: {
                ...(typeof title === 'string' && { title: title.trim() }),
                ...(typeof imageUrl === 'string' && { imageUrl }),
                ...(typeof order === 'number' && Number.isFinite(order) && { order }),
            },
        });
        if (before) {
            await logFieldChanges(adminId, 'Product', productId, before, product);
        }
        // 작가 번호(#3-1 등)의 앞자리가 상품 순서라서 순서가 바뀌면 같이 다시 매김
        if (typeof order === 'number' && Number.isFinite(order)) {
            await renumberDirectors(productId, order);
        }
        return NextResponse.json(product);
    }
    catch (e) {
        console.error('[PATCH /api/admin/products/:id]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
