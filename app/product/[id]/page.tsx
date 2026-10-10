export const revalidate = 60;
// 빌드 때 미리 만들 페이지는 없지만, 빈 배열을 내보내야 [id] 페이지가 첫 방문 시 한 번 그려진 뒤
// revalidate 동안 캐시됨 (없으면 Next 15가 매 요청 새로 그리는 동적 페이지로 빌드함)
export function generateStaticParams() {
    return [];
}
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import ProductGalleryLayout from './_components/product-gallery-layout';
import HomeFooter from '@/app/_components/home-footer';
import type { Metadata } from 'next';
import { cache } from 'react';
type Props = {
    params: Promise<{
        id: string;
    }>;
};
const getProduct = cache((id: number) => prisma.product.findUnique({
    where: { id },
    include: { images: { orderBy: { order: 'asc' } } },
}));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const product = await getProduct(Number(id));
    if (!product)
        return { title: 'Not Found' };
    return {
        title: product.title,
        description: product.title,
    };
}
export default async function ProductDetailPage({ params }: Props) {
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isInteger(idNum) || idNum <= 0)
        notFound();
    const [product, directorLinks] = await Promise.all([
        getProduct(Number(idNum)),
        prisma.productDirector.findMany({
            where: { productId: idNum },
            include: {
                director: {
                    include: {
                        packages: {
                            include: {
                                director: true,
                                addons: {
                                    include: { addon: true },
                                    orderBy: { order: 'asc' },
                                },
                                inclusions: {
                                    include: { inclusion: true },
                                    orderBy: { order: 'asc' },
                                },
                                partners: {
                                    include: {
                                        partner: {
                                            include: { instagramAccounts: { orderBy: { order: 'asc' } } },
                                        },
                                    },
                                    orderBy: { order: 'asc' },
                                },
                                images: { orderBy: { order: 'asc' } },
                            },
                            orderBy: { order: 'asc' },
                        },
                    },
                },
            },
            orderBy: { director: { order: 'asc' } },
        }),
    ]);
    if (!product)
        notFound();
    const isWedding = product.section.startsWith('Photographers in ');
    const isSnap = product.section.startsWith('Casual Photoshoot in ');
    const isPackageProduct = isWedding || isSnap;
    const headerBrand = isSnap ? 'hype-snap' : 'hype-wedding';
    const weddingData = isPackageProduct
        ? await (async () => {
            // 가격은 로그인 후 /pricing API로만 받아야 하므로, 화면에 넘기는 작가 객체에는
            // 가격이 들어 있는 packages를 붙이지 않고 표시용 필드만 남김
            const directors = directorLinks.map(({ director: d }) => ({
                id: d.id,
                number: d.number,
                name: d.name,
                instagram: d.instagram,
            }));
            const packages = directorLinks.flatMap(({ director: d }) => d.packages.map((pkg) => ({
                ...pkg,
                priceSNS: 0,
                priceNoSNS: 0,
                hasPriceSNS: pkg.priceSNS > 0,
                hasPriceNoSNS: pkg.priceNoSNS > 0,
                isSinglePrice: pkg.isSinglePrice,
            })));
            return { directors, packages };
        })()
        : null;
    return (<div className="bg-white text-[black] min-h-screen flex flex-col">
      <SyncBrand brand={headerBrand}/>
      <Header brand={headerBrand}/>

      <main className="pt-14 flex-1">
        <ProductGalleryLayout product={product} section={product.section} isPackageProduct={isPackageProduct} weddingData={weddingData}/>
      </main>
      <HomeFooter />
    </div>);
}
