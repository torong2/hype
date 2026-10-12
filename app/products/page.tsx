export const revalidate = 60;
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import SubTabBar from '@/components/sub-tab-bar';
import { regionSubTabs } from '@/lib/service-sub-tabs';
import { prisma } from '@/lib/prisma';
import { productCardSelect, toProductCards } from '@/lib/product-card-data';
import ProductSections from '../_components/product-sections';
import { firstParam, type SearchParamValue } from '@/lib/search-params';
import HomeFooter from '../_components/home-footer';
export async function generateMetadata({ searchParams }: {
    searchParams: Promise<{ section?: SearchParamValue }>;
}): Promise<import('next').Metadata> {
    const section = firstParam((await searchParams).section);
    const brand = section?.includes('Casual') ? 'HYPE SNAP' : 'HYPE WEDDING';
    return { title: section ? `${section} | ${brand}` : `All Products | HYPE WEDDING` };
}
export default async function ProductPage({ searchParams, }: {
    searchParams: Promise<{
        section?: SearchParamValue;
    }>;
}) {
    const section = firstParam((await searchParams).section);
    const productsRaw = await prisma.product.findMany({
        where: { section },
        orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        select: productCardSelect,
    });
    const products = toProductCards(productsRaw);
    const brand = section?.includes('Casual') ? 'hype-snap' : 'hype-wedding';
    return (<div style={{
            backgroundColor: '#fff',
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
        }}>
      <SyncBrand brand={brand}/>
      <Header brand={brand}/>
      <div style={{ paddingTop: 56 }}>
        <SubTabBar tabs={regionSubTabs(brand)}/>
      </div>
      <main style={{ flex: 1 }}>
        
        <ProductSections sections={[
            { title: section ?? 'All Products', products, showAll: true },
        ]}/>
      </main>
      <HomeFooter />
    </div>);
}
