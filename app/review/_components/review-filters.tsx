'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useIsMobile } from '@/hooks/useIsMobile';
import { primaryButtonStyle } from '@/lib/button-style';
type Director = {
  id: number;
  number: string;
  name: string;
  location: string | null;
  category: string;
};
function formatDirectorLabel(d: Director) {
  const categoryLabel = d.category === 'snap' ? 'Snap' : 'Wedding';
  const locationLabel = d.location ?? 'Seoul';
  const num = d.number.replace('#', '').split('-')[0].padStart(2, '0');
  return `${categoryLabel} | ${locationLabel} ${num} - ${d.name}`;
}
const selectStyle: React.CSSProperties = {
  width: 180,
  padding: '8px 32px 8px 12px',
  borderRadius: 6,
  border: '1px solid #000',
  fontSize: 13,
  color: '#000',
  background:
    '#fff url(\'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="10" height="6" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" fill="none" stroke="black" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>\') no-repeat right 10px center',
  appearance: 'none',
  WebkitAppearance: 'none',
  MozAppearance: 'none',
  boxSizing: 'border-box',
};
export default function ReviewFilters({
  productType,
  location,
  directorId,
  brand,
}: {
  productType?: string;
  location?: string;
  directorId?: string;
  brand?: 'hype-wedding' | 'hype-snap';
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const [directors, setDirectors] = useState<Director[]>([]);
  useEffect(() => {
    const params = new URLSearchParams();
    if (location) params.set('location', location);
    if (productType) params.set('category', productType);
    const qs = params.toString();
    fetch(`/api/directors${qs ? `?${qs}` : ''}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setDirectors(Array.isArray(data) ? data : []))
      .catch(() => setDirectors([]));
  }, [location, productType]);
  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set(key, value);
    else params.delete(key);
    if (key === 'location' || key === 'productType')
      params.delete('directorId');
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`);
  }
  return (
    <div
      style={{
        position: 'sticky',
        top: 56,
        zIndex: 40,
        background: '#fff',
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between',
        alignItems: isMobile ? 'stretch' : 'center',
        gap: 12,
        padding: '16px 0',
        borderBottom: '1px solid #000',
        marginBottom: 24,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: isMobile ? 'nowrap' : 'wrap',
          justifyContent: isMobile ? 'space-between' : 'center',
          gap: isMobile ? 4 : 12,
          width: isMobile ? '100%' : undefined,
        }}
      >
        <select
          style={{
            ...selectStyle,
            flex: isMobile ? '1 1 0' : undefined,
            minWidth: 0,
            width: isMobile ? 0 : selectStyle.width,
            padding: isMobile ? '6px 20px 6px 4px' : selectStyle.padding,
            fontSize: isMobile ? 11 : selectStyle.fontSize,
          }}
          value={productType ?? ''}
          onChange={(e) => updateParam('productType', e.target.value)}
        >
          <option value="">All Services</option>
          <option value="wedding">Wedding</option>
          <option value="snap">Snap</option>
        </select>
        <select
          style={{
            ...selectStyle,
            flex: isMobile ? '1 1 0' : undefined,
            minWidth: 0,
            width: isMobile ? 0 : selectStyle.width,
            padding: isMobile ? '6px 20px 6px 4px' : selectStyle.padding,
            fontSize: isMobile ? 11 : selectStyle.fontSize,
          }}
          value={location ?? ''}
          onChange={(e) => updateParam('location', e.target.value)}
        >
          <option value="">All Locations</option>
          <option value="jeju">Jeju</option>
          <option value="seoul">Seoul</option>
          <option value="gyeongju">Gyeongju</option>
          <option value="busan">Busan</option>
        </select>
        <select
          style={{
            ...selectStyle,
            flex: isMobile ? '1 1 0' : undefined,
            minWidth: 0,
            width: isMobile ? 0 : selectStyle.width,
            padding: isMobile ? '6px 20px 6px 4px' : selectStyle.padding,
            fontSize: isMobile ? 11 : selectStyle.fontSize,
          }}
          value={directorId ?? ''}
          onChange={(e) => updateParam('directorId', e.target.value)}
        >
          <option value="">All Photographers</option>
          {directors.map((d) => (
            <option key={d.id} value={d.id}>
              {formatDirectorLabel(d)}
            </option>
          ))}
        </select>
      </div>
      <Link
        // Snap 리뷰에서 들어가면 작성 화면도 Snap 브랜드로 보이게 brand를 넘김
        href={brand === 'hype-snap' ? '/review/write?brand=hype-snap' : '/review/write'}
        className="write-review-btn"
        style={{
          ...primaryButtonStyle,
          padding: isMobile ? '10px 0' : primaryButtonStyle.padding,
          textAlign: 'center',
          width: isMobile ? '100%' : undefined,
          boxSizing: 'border-box',
        }}
      >
        Write a Review
      </Link>
    </div>
  );
}
