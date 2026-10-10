import type { Prisma } from '@/app/generated/prisma/client';
import { getProductNumber } from '@/lib/product-number';

// 인덱스(홈/목록) 상품 카드용 조회. 카드를 누르는 순간 상세 페이지 첫 사진을 미리 받을 수 있도록
// 작가별 패키지 사진 주소도 앞에서부터 몇 장 같이 가져옴
export const productCardSelect = {
    id: true,
    title: true,
    imageUrl: true,
    section: true,
    directors: {
        select: {
            director: {
                select: {
                    number: true,
                    order: true,
                    packages: {
                        orderBy: { order: 'asc' },
                        select: { images: { orderBy: { order: 'asc' }, take: 3, select: { webUrl: true } } },
                    },
                },
            },
        },
    },
} satisfies Prisma.ProductSelect;

type ProductCardRow = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

const PREVIEW_COUNT = 3;

// 상세 페이지 갤러리 첫 화면과 같은 순서로 계산해야 미리 받은 파일이 그대로 쓰임:
// 첫 작가(order 오름차순) → 패키지 순서 → 사진 순서, webUrl 기준 중복 제거
function getPreviewUrls(product: ProductCardRow): string[] {
    const firstDirector = product.directors
        .map((d) => d.director)
        .reduce<ProductCardRow['directors'][number]['director'] | null>((first, d) => (!first || d.order < first.order ? d : first), null);
    if (!firstDirector)
        return [];
    const urls: string[] = [];
    for (const pkg of firstDirector.packages) {
        for (const img of pkg.images) {
            if (!urls.includes(img.webUrl))
                urls.push(img.webUrl);
            if (urls.length >= PREVIEW_COUNT)
                return urls;
        }
    }
    return urls;
}

// 카드 번호는 기존과 동일하게 getProductNumber로 계산하고, 클라이언트로는 카드에 필요한 필드만 넘김
export function toProductCards(products: ProductCardRow[]) {
    return products.map((p) => {
        const packageUrls = getPreviewUrls(p);
        return {
            id: p.id,
            title: p.title,
            imageUrl: p.imageUrl,
            section: p.section,
            number: getProductNumber(p),
            // 패키지 사진이 없으면 상세 페이지가 대표 이미지를 첫 사진으로 보여주므로 그걸 미리 받음
            previewUrls: packageUrls.length ? packageUrls : p.imageUrl ? [p.imageUrl] : [],
        };
    });
}
