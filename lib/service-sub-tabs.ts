import type { SubTab } from '@/components/sub-tab-bar';
// Snap은 제주/서울 외에 경주/부산도 지원하지만, Wedding은 아직 제주/서울만 운영함
const REGIONS_BY_BRAND: Record<'hype-wedding' | 'hype-snap', string[]> = {
    'hype-wedding': ['Jeju', 'Seoul'],
    'hype-snap': ['Jeju', 'Seoul', 'Gyeongju', 'Busan'],
};
function buildRegionTabs(brand: 'hype-wedding' | 'hype-snap'): SubTab[] {
    const prefix = brand === 'hype-snap' ? 'Casual Photoshoot in' : 'Photographers in';
    return REGIONS_BY_BRAND[brand].map((region) => ({
        label: region,
        href: `/products?section=${encodeURIComponent(`${prefix} ${region}`)}`,
    }));
}
export function contentSubTabs(brand: 'hype-wedding' | 'hype-snap'): SubTab[] {
    return buildRegionTabs(brand);
}
export function offerSubTabs(brand: 'hype-wedding' | 'hype-snap'): SubTab[] {
    if (brand === 'hype-snap') {
        return [{ label: 'Packages', href: '/packages?brand=hype-snap' }];
    }
    return [
        { label: 'Why Us', id: 'why-us' },
        { label: 'Service Details', id: 'service-details' },
        { label: 'Shoot Timeline', id: 'shoot-timeline' },
        { label: 'Packages', href: '/packages' },
    ];
}
export function regionSubTabs(brand: 'hype-wedding' | 'hype-snap'): SubTab[] {
    return buildRegionTabs(brand);
}
