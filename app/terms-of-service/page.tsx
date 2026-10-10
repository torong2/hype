import type { Metadata } from 'next';
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import TermsOfServiceContent from '@/components/terms-of-service-content';
import HomeFooter from '@/app/_components/home-footer';
export const metadata: Metadata = {
    title: 'Terms of Service | HYPE WEDDING',
    description: 'Terms of Service for HYPE WEDDING and HYPE SNAP, operated by HYPEPIG.',
};
export default async function TermsOfServicePage({ searchParams, }: {
    searchParams: Promise<{
        brand?: string;
    }>;
}) {
    const { brand } = await searchParams;
    const activeBrand = brand === 'hype-snap' ? 'hype-snap' : 'hype-wedding';
    return (<div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <SyncBrand brand={activeBrand}/>
      <Header brand={activeBrand}/>
      <main style={{
            maxWidth: 760,
            margin: '0 auto',
            padding: '120px 24px 120px',
            flex: 1,
            width: '100%',
        }}>
        <h1 style={{
            fontSize: 32,
            fontWeight: 800,
            marginBottom: 40,
            letterSpacing: '-0.5px',
        }}>
          Terms of Service
        </h1>

        <TermsOfServiceContent />
      </main>
      <HomeFooter />
    </div>);
}
