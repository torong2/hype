export const revalidate = 60;
import { prisma } from '@/lib/prisma';
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import SubTabBar from '@/components/sub-tab-bar';
import { contentSubTabs } from '@/lib/service-sub-tabs';
import { productCardSelect, toProductCards } from '@/lib/product-card-data';
import ProductSections from '../_components/product-sections';
import HomeFooter from '../_components/home-footer';
// Snap은 제주/서울 외에 경주/부산도 운영함
const SNAP_REGIONS = ['Jeju', 'Seoul', 'Gyeongju', 'Busan'];
export const metadata: import('next').Metadata = { title: 'Casual Photoshoot | HYPE SNAP' };
export default async function CasualPage() {
    const regionResults = await Promise.all(
        SNAP_REGIONS.map((region) =>
            prisma.product.findMany({
                where: { section: `Casual Photoshoot in ${region}` },
                orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
                select: productCardSelect,
            }),
        ),
    );
    const regionSections = SNAP_REGIONS.map((region, i) => ({
        title: `Casual Photoshoot in ${region}`,
        subtitle: 'With Couple, Friend and Family',
        products: toProductCards(regionResults[i]),
    }));
    return (<div>
      <SyncBrand brand="hype-snap"/>
      <Header brand="hype-snap"/>
      <main style={{ paddingTop: 56 }}>
        <SubTabBar tabs={contentSubTabs('hype-snap')}/>
        <ProductSections sections={regionSections}/>
      </main>
      <HomeFooter />
    </div>);
}
