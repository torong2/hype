import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import HomeFooter from '@/app/_components/home-footer';
import ReviewForm from './_components/review-form';
import { firstParam, type SearchParamValue } from '@/lib/search-params';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
    title: 'Write a Review | HYPE WEDDING',
};
// 브랜드를 고정으로 hype-wedding만 쓰고 있어서 Snap 리뷰에서 들어와도 헤더, 버튼이 Wedding 그린이었음
export default async function ReviewWritePage({ searchParams }: {
    searchParams: Promise<{ brand?: SearchParamValue }>;
}) {
    const brand = firstParam((await searchParams).brand) === 'hype-snap' ? 'hype-snap' : 'hype-wedding';
    return (<div style={{ minHeight: '100vh' }}>
      <SyncBrand brand={brand}/>
      <Header brand={brand}/>
      <main style={{ paddingTop: 56 }}>
        <div style={{ maxWidth: 640, margin: '0 auto', padding: '40px 20px 80px' }}>
          <Link
            href={brand === 'hype-snap' ? '/review?brand=hype-snap' : '/review'}
            className="mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-[#666] no-underline hover:text-[#111]"
          >
            ← Back
          </Link>
          <h1 style={{ fontSize: 28, fontWeight: 800, fontStyle: 'italic', margin: '0 0 24px' }}>
            Write a Review
          </h1>
          <ReviewForm />
        </div>
      </main>
      <HomeFooter />
    </div>);
}
