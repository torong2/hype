export const revalidate = 60;
import type { Metadata } from 'next';
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import SubTabBar from '@/components/sub-tab-bar';
import { contentSubTabs } from '@/lib/service-sub-tabs';
import { prisma } from '@/lib/prisma';
import { withProductNumbers } from '@/lib/product-number';
import ProductSections from '../_components/product-sections';
import HomeFooter from '../_components/home-footer';
export const metadata: Metadata = {
    title: 'Packages | HYPE WEDDING',
    description: 'Packages offered by HYPE WEDDING and HYPE SNAP.',
};
// Wedding은 제주/서울만, Snap은 제주/서울/경주/부산 운영함
const REGIONS_BY_BRAND: Record<'hype-wedding' | 'hype-snap', string[]> = {
    'hype-wedding': ['Jeju', 'Seoul'],
    'hype-snap': ['Jeju', 'Seoul', 'Gyeongju', 'Busan'],
};
export default async function PackagesPage({ searchParams, }: {
    searchParams: Promise<{
        brand?: string;
    }>;
}) {
    const { brand } = await searchParams;
    const activeBrand = brand === 'hype-snap' ? 'hype-snap' : 'hype-wedding';
    const prefix = activeBrand === 'hype-snap' ? 'Casual Photoshoot in' : 'Photographers in';
    const regions = REGIONS_BY_BRAND[activeBrand];
    const regionResults = await Promise.all(
        regions.map((region) =>
            prisma.product.findMany({
                where: { section: `${prefix} ${region}` },
                orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
                select: {
                    id: true,
                    title: true,
                    imageUrl: true,
                    section: true,
                    directors: { select: { director: { select: { number: true } } } },
                },
            }),
        ),
    );
    const regionSections = regions.map((region, i) => ({
        title: `${prefix} ${region}`,
        products: withProductNumbers(regionResults[i]),
        showAll: true,
    }));
    return (<div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <SyncBrand brand={activeBrand}/>
      <Header brand={activeBrand}/>
      <main style={{ paddingTop: 56, flex: 1 }}>
        <SubTabBar tabs={contentSubTabs(activeBrand)}/>
        <ProductSections sections={regionSections}/>
      </main>
      <HomeFooter />
    </div>);
}
