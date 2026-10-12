import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
type Props = {
    params: Promise<{
        id: string;
    }>;
};
// 패키지 가격은 로그인한 회원에게만 보여줌 상품 상세 페이지 HTML에는 가격을 0으로 넘기고 실제 값은 여기서만 내려줌
export async function GET(request: NextRequest, { params }: Props) {
    const session = await auth();
    // auth()는 설정 오류 때 빈 값이 아닌 걸 돌려줄 수 있어서(로컬에서 UntrustedHost로 확인) 사용자 id까지 확인
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isInteger(idNum) || idNum <= 0) {
        return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }
    const directorLinks = await prisma.productDirector.findMany({
        where: { productId: idNum },
        include: {
            director: {
                include: {
                    packages: { select: { id: true, priceSNS: true, priceNoSNS: true } },
                },
            },
        },
    });
    const prices: Record<number, {
        priceSNS: number;
        priceNoSNS: number;
    }> = {};
    for (const link of directorLinks) {
        for (const pkg of link.director.packages) {
            prices[pkg.id] = { priceSNS: pkg.priceSNS, priceNoSNS: pkg.priceNoSNS };
        }
    }
    return NextResponse.json({ prices });
}
