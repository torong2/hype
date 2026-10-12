import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';
import { getSiteUrl } from '@/lib/site-url';

// 검색엔진용 페이지 목록, 상품과 공개된 매거진은 DB에서 읽어서 1시간마다 다시 만듦
export const revalidate = 3600;

const STATIC_PATHS = [
    '/', '/hype-snap', '/about', '/service', '/packages', '/products', '/wedding', '/casual',
    '/review', '/editorial', '/faq', '/inquiry', '/booking-process', '/contact', '/partnership',
    '/privacy-policy', '/terms-of-service',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const site = getSiteUrl();
    const [products, magazines] = await Promise.all([
        prisma.product.findMany({ select: { id: true, updatedAt: true } }),
        prisma.magazine.findMany({ where: { published: true }, select: { id: true, updatedAt: true } }),
    ]);
    return [
        ...STATIC_PATHS.map((path) => ({ url: `${site}${path}` })),
        ...products.map((p) => ({ url: `${site}/product/${p.id}`, lastModified: p.updatedAt })),
        ...magazines.map((m) => ({ url: `${site}/editorial/${m.id}`, lastModified: m.updatedAt })),
    ];
}
