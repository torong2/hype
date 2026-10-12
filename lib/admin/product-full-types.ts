// 섹션 이름 끝의 ' in <지역>'이 상품 번호 앞 지역명이 됨 (lib/product-number.ts), 형식을 바꾸면 번호 표시도 바뀜
const ALLOWED_SECTIONS = new Set([
    'Photographers in Jeju',
    'Photographers in Seoul',
    'Casual Photoshoot in Jeju',
    'Casual Photoshoot in Seoul',
    'Casual Photoshoot in Gyeongju',
    'Casual Photoshoot in Busan',
]);
const ALLOWED_PARTNER_ROLES = new Set(['hmu', 'dress', 'suit', 'bouquet', 'videographer']);

export interface FullPackageImageInput {
    originalUrl: string;
    webUrl?: string | null;
    thumbUrl?: string | null;
    blurDataUrl?: string | null;
    order: number;
}

export interface FullAddonInput {
    displayName: string;
    price: number;
    desc?: string | null;
    order: number;
}

export interface FullInclusionInput {
    name: string;
    order: number;
}

export interface FullPartnerInput {
    role: string;
    displayName: string;
    instagramHandles: string[];
    order: number;
}

export interface FullPackageInput {
    name: string;
    isSinglePrice: boolean;
    priceSNS: number;
    priceNoSNS: number;
    shootingTime: string;
    shootingTimeDetail?: string | null;
    locations: string;
    locationsDetail?: string | null;
    originalPhotos: string;
    originalPhotosDetail?: string | null;
    retouched: number;
    retouchedDetail?: string | null;
    order: number;
    images: FullPackageImageInput[];
    addons: FullAddonInput[];
    inclusions: FullInclusionInput[];
    partners: FullPartnerInput[];
}

export interface FullDirectorInput {
    number: string;
    name: string;
    instagram?: string | null;
    location: string;
    category: string;
    order: number;
    packages: FullPackageInput[];
}

export interface FullProductInput {
    section: string;
    title: string;
    imageUrl?: string | null;
    directors: FullDirectorInput[];
}

function isNonNegativeInt(value: unknown): boolean {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

export function validateFullProductInput(body: unknown): { error: string } | { data: FullProductInput } {
    if (typeof body !== 'object' || body === null) {
        return { error: 'Invalid request body' };
    }
    const b = body as Record<string, unknown>;
    if (typeof b.section !== 'string' || !ALLOWED_SECTIONS.has(b.section)) {
        return { error: 'Invalid section' };
    }
    if (typeof b.title !== 'string' || !b.title.trim()) {
        return { error: 'title is required' };
    }
    if (!Array.isArray(b.directors) || b.directors.length === 0) {
        return { error: 'At least one director is required' };
    }
    for (const dir of b.directors) {
        if (typeof dir !== 'object' || dir === null) {
            return { error: 'Invalid director' };
        }
        const d = dir as Record<string, unknown>;
        if (typeof d.number !== 'string' || !d.number.trim()) {
            return { error: 'Director number is required' };
        }
        if (typeof d.name !== 'string' || !d.name.trim()) {
            return { error: 'Director name is required' };
        }
        if (typeof d.location !== 'string' || typeof d.category !== 'string' || !isNonNegativeInt(d.order)) {
            return { error: 'Invalid director location, category or order' };
        }
        if (!Array.isArray(d.packages) || d.packages.length === 0) {
            return { error: 'Each director needs at least one package' };
        }
        for (const pkg of d.packages) {
            if (typeof pkg !== 'object' || pkg === null) {
                return { error: 'Invalid package' };
            }
            const p = pkg as Record<string, unknown>;
            if (typeof p.name !== 'string' || !p.name.trim()) {
                return { error: 'Package name is required' };
            }
            // 음수나 NaN 가격도 typeof number라 통과했었음, DB 칸이 정수라 소수도 막음
            if (!isNonNegativeInt(p.priceSNS) || !isNonNegativeInt(p.priceNoSNS)) {
                return { error: 'Package prices must be non-negative integers' };
            }
            if (typeof p.isSinglePrice !== 'boolean' || !isNonNegativeInt(p.order)) {
                return { error: 'Invalid package isSinglePrice or order' };
            }
            if (!isNonNegativeInt(p.retouched)) {
                return { error: 'retouched must be a non-negative integer' };
            }
            // 아래 칸들은 저장할 때 .trim()이나 배열 순회를 해서, 타입이 다르면 검증을 통과한 뒤 500이 났음
            for (const key of ['shootingTime', 'locations', 'originalPhotos'] as const) {
                if (typeof p[key] !== 'string') return { error: `${key} must be a string` };
            }
            for (const key of ['images', 'addons', 'inclusions', 'partners'] as const) {
                if (!Array.isArray(p[key])) return { error: `${key} must be an array` };
            }
            for (const img of p.images as unknown[]) {
                if (typeof (img as Record<string, unknown>)?.originalUrl !== 'string') {
                    return { error: 'Invalid image' };
                }
            }
            for (const addon of p.addons as unknown[]) {
                const a = addon as Record<string, unknown>;
                if (typeof a?.displayName !== 'string' || !isNonNegativeInt(a.price)) {
                    return { error: 'Invalid add-on' };
                }
            }
            for (const inclusion of p.inclusions as unknown[]) {
                if (typeof (inclusion as Record<string, unknown>)?.name !== 'string') {
                    return { error: 'Invalid inclusion' };
                }
            }
            for (const partner of p.partners as unknown[]) {
                const pt = partner as Record<string, unknown>;
                if (typeof pt?.role !== 'string' || !ALLOWED_PARTNER_ROLES.has(pt.role)) {
                    return { error: `Invalid partner role: ${String(pt?.role)}` };
                }
                if (typeof pt.displayName !== 'string' || !Array.isArray(pt.instagramHandles) || !pt.instagramHandles.every((h) => typeof h === 'string')) {
                    return { error: 'Invalid partner' };
                }
            }
        }
    }
    return { data: b as unknown as FullProductInput };
}
