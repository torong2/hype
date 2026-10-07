export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma';
import Header from '@/components/header';
import HeroCarousel from '@/components/hero-carousel';
import Link from 'next/link';
import { withProductNumbers } from '@/lib/product-number';
import ProductSections from '../_components/product-sections';
import HomeFooter from '../_components/home-footer';
import EditorialSection from '../_components/editorial-section';
import OurServiceSection from '@/app/service/_components/our-service-section';
// Snap은 제주/서울 외에 경주/부산도 운영함
const SNAP_REGIONS = ['Jeju', 'Seoul', 'Gyeongju', 'Busan'];
export default async function HypeSnapPage() {
  const [regionResults, heroRow, magazines] = await Promise.all([
    Promise.all(
      SNAP_REGIONS.map((region) =>
        prisma.product.findMany({
          where: { section: `Casual Photoshoot in ${region}` },
          orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
          take: 8,
          select: {
            id: true,
            title: true,
            imageUrl: true,
            section: true,
            directors: { select: { director: { select: { number: true } } } },
          },
        }),
      ),
    ),
    prisma.siteConfig.findUnique({
      where: { key: 'images_hero_snap' },
    }),
    prisma.magazine.findMany({
      where: { published: true },
      orderBy: [{ createdAt: 'desc' }],
      take: 3,
      select: {
        id: true,
        title: true,
        imageUrl: true,
      },
    }),
  ]);
  const regionSections = SNAP_REGIONS.map((region, i) => ({
    title: `Casual Photoshoot in ${region}`,
    products: withProductNumbers(regionResults[i]),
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
        <div className="home-service-align">
          <OurServiceSection showHeader={false} />
        </div>
        <EditorialSection magazines={magazines} />
      </main>
      <HomeFooter />
    </div>
  );
}
