import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withProductNumbers } from '@/lib/product-number';
import { getAdminId } from '@/lib/admin-auth';
// searchParams를 읽어서 원래 dynamic이긴 한데, 어드민에서 상세 이미지를 올린 직후에도
// 캐시된 이전 응답이 보이는 문제가 있어서 명시적으로 캐시를 막음
export const dynamic = 'force-dynamic';
// 어드민 상품 폼에서만 씀 (공개 페이지는 서버에서 DB를 직접 읽음), 예전엔 로그인 없이 전체 상품을 내려줬음
export async function GET(request: NextRequest) {
    if (!(await getAdminId(request))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const section = request.nextUrl.searchParams.get('section');
    try {
        const products = await prisma.product.findMany({
            where: section ? { section } : undefined,
            orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
            include: {
                images: { orderBy: { order: 'asc' } },
                directors: { select: { director: { select: { number: true } } } },
            },
        });
        return NextResponse.json(withProductNumbers(products), {
            headers: { 'Cache-Control': 'no-store' },
        });
    }
    catch (e) {
        console.error('[GET /api/products]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
