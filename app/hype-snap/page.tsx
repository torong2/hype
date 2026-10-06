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
export default async function HypeSnapPage() {
  const [jejuRaw, seoulRaw, heroRow, magazines] = await Promise.all([
    prisma.product.findMany({
      where: { section: 'Casual Photoshoot in Jeju' },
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
    prisma.product.findMany({
      where: { section: 'Casual Photoshoot in Seoul' },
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
  const jeju = withProductNumbers(jejuRaw);
  const seoul = withProductNumbers(seoulRaw);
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

        <ProductSections
          sections={[
            {
              title: 'Casual Photoshoot in Jeju',
              products: jeju,
            },
            {
              title: 'Casual Photoshoot in Seoul',
              products: seoul,
            },
          ]}
        />
        <div className="home-service-align">
          <OurServiceSection showHeader={false} />
        </div>
        <EditorialSection magazines={magazines} />
      </main>
      <HomeFooter />
    </div>
  );
}
