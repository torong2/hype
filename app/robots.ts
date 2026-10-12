import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

// 어드민, 계정, API 경로는 검색에 안 잡히게 막고 나머지는 허용
export default function robots(): MetadataRoute.Robots {
    const site = getSiteUrl();
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/api/', '/gatekeeper-7f3k9', '/account', '/onboarding', '/reset-password', '/review/write', '/editorial/write', '/editorial/manage'],
        },
        sitemap: `${site}/sitemap.xml`,
    };
}
