import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import SubTabBar from '@/components/sub-tab-bar';
import { offerSubTabs } from '@/lib/service-sub-tabs';
import WhyHypeSection from './_components/why-hype-section';
import OurServiceSection from './_components/our-service-section';
import ShootScheduleSection from './_components/shoot-schedule-section';
import ShootDayTimelineSection from './_components/shoot-day-timeline-section';
import HomeFooter from '@/app/_components/home-footer';
export const metadata: Metadata = {
  title: 'Service | HYPE WEDDING',
  description: 'What HYPE WEDDING and HYPE SNAP offer.',
};
export default async function OfferPage({
  searchParams,
}: {
  searchParams: Promise<{
    brand?: string;
  }>;
}) {
  const { brand } = await searchParams;
  const activeBrand = brand === 'hype-snap' ? 'hype-snap' : 'hype-wedding';
  // Snap은 아직 Service 콘텐츠가 기획되지 않아 빈 페이지가 보이므로 Packages로 보냄
  if (activeBrand === 'hype-snap') redirect('/packages?brand=hype-snap');
  return (
    <div
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      <SyncBrand brand={activeBrand}/>
      <Header brand={activeBrand} />
      <main style={{ paddingTop: 56, flex: 1 }}>
        <SubTabBar tabs={offerSubTabs(activeBrand)} />
        {activeBrand === 'hype-wedding' && (
          <>
            <section
              style={{
                minHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <WhyHypeSection />
            </section>
            <section
              style={{
                minHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <OurServiceSection />
            </section>
            <section
              style={{
                minHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <ShootScheduleSection />
              <ShootDayTimelineSection />
            </section>
          </>
        )}
      </main>
      <HomeFooter />
    </div>
  );
}
