export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma';
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import HeroCarousel from '@/components/hero-carousel';
import Link from 'next/link';
import { productCardSelect, toProductCards } from '@/lib/product-card-data';
import ProductSections from '../_components/product-sections';
import HomeFooter from '../_components/home-footer';
// Snap은 제주/서울 외에 경주/부산도 운영함
const SNAP_REGIONS = ['Jeju', 'Seoul', 'Gyeongju', 'Busan'];
// 따로 안 정하면 루트 레이아웃의 "HYPE WEDDING"이 Snap 페이지 제목으로 나갔음
export const metadata: import('next').Metadata = {
    title: 'HYPE SNAP',
    description: 'Casual photoshoots in Jeju, Seoul, Gyeongju and Busan with HYPE SNAP.',
};
export default async function HypeSnapPage() {
  const [regionResults, heroRow] = await Promise.all([
    Promise.all(
      SNAP_REGIONS.map((region) =>
        prisma.product.findMany({
          where: { section: `Casual Photoshoot in ${region}` },
          orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
          take: 8,
          select: productCardSelect,
        }),
      ),
    ),
    prisma.siteConfig.findUnique({
      where: { key: 'images_hero_snap' },
    }),
  ]);
  const regionSections = SNAP_REGIONS.map((region, i) => ({
    title: `Casual Photoshoot in ${region}`,
    products: toProductCards(regionResults[i]),
  }));
  const heroImages: string[] = (() => {
    try {
      const parsed: unknown = JSON.parse(heroRow?.value ?? '[]');
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  })();
  return (
    <div
      style={{
        backgroundColor: '#fff',
        color: '#000',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <SyncBrand brand="hype-snap"/>
      <Header brand="hype-snap" />

      <main style={{ paddingTop: 56, flex: 1 }}>
        <HeroCarousel images={heroImages}>
          <div className="dday-banner">
            <div className="dday-banner-text"></div>
            <Link href="/inquiry?brand=hype-snap" className="dday-banner-cta">
              Inquiry
            </Link>
          </div>
          <div className="dday-banner">
            <div className="dday-banner-text"></div>
            <Link href="/packages?brand=hype-snap" className="dday-banner-cta">
              Package
            </Link>
          </div>
        </HeroCarousel>

        <ProductSections sections={regionSections} />
      </main>
      <HomeFooter />
    </div>
  );
}
