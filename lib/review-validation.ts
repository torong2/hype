import { getCodes } from 'country-list';
import { isStrongGuestPassword } from '@/lib/guest-password';
import { REVIEW_LOCATIONS } from '@/lib/review-queries';

// 리뷰 작성(POST)과 수정(PATCH)이 같은 규칙을 쓰도록 한곳에 모아둠
// 화면(review-form)은 국가를 2글자 코드로, 촬영일을 YYYY-MM-DD로 보냄
export const REVIEW_NAME_MAX = 50;
export const REVIEW_CONTENT_MAX = 5000;
export const GUEST_PASSWORD_MAX = 100;

const PRODUCT_TYPES = new Set(['wedding', 'snap']);
const COUNTRY_CODES = new Set(getCodes());
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export type ReviewFields = {
    content?: string;
    country?: string;
    shootingDate?: string;
    productType?: string;
    location?: string;
    rating?: number | null;
    directorId?: number | null;
};

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function isRealDate(value: string): boolean {
    const m = DATE_PATTERN.exec(value);
    if (!m) return false;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const date = new Date(Date.UTC(y, mo - 1, d));
    // 2026-02-31처럼 형식만 맞고 없는 날짜는 Date가 다음 달로 넘겨버리므로 되돌려 비교
    return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

// directorId는 화면에서 숫자 또는 숫자 문자열로 옴. 빈 값은 "작가 선택 안 함"
function parseDirectorId(value: unknown): number | null | undefined {
    if (value === null || value === '' || value === 0) return null;
    const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
    return Number.isInteger(n) && n > 0 ? n : undefined;
}

// create: 필수 필드가 모두 있어야 함 / update: 보낸 필드만 검사
export function validateReviewFields(
    body: Record<string, unknown>,
    mode: 'create' | 'update',
): Result<ReviewFields> {
    const { content, country, shootingDate, productType, location, rating, directorId } = body;
    const has = (v: unknown) => v !== undefined;
    const data: ReviewFields = {};

    if (mode === 'create' && (!content || !country || !shootingDate)) {
        return { ok: false, error: 'missing required fields' };
    }
    if (has(content)) {
        if (typeof content !== 'string' || !content.trim() || content.length > REVIEW_CONTENT_MAX)
            return { ok: false, error: `content must be 1 to ${REVIEW_CONTENT_MAX} characters` };
        data.content = content;
    }
    if (has(country)) {
        if (typeof country !== 'string' || !COUNTRY_CODES.has(country))
            return { ok: false, error: 'invalid country' };
        data.country = country;
    }
    if (has(shootingDate)) {
        if (typeof shootingDate !== 'string' || !isRealDate(shootingDate))
            return { ok: false, error: 'shootingDate must be a valid YYYY-MM-DD date' };
        data.shootingDate = shootingDate;
    }
    if (mode === 'create' || has(productType)) {
        if (typeof productType !== 'string' || !PRODUCT_TYPES.has(productType))
            return { ok: false, error: 'invalid productType' };
        data.productType = productType;
    }
    if (mode === 'create' || has(location)) {
        if (typeof location !== 'string' || !REVIEW_LOCATIONS.has(location))
            return { ok: false, error: 'invalid location' };
        data.location = location;
    }
    if (has(rating)) {
        if (rating !== null && (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5))
            return { ok: false, error: 'rating must be an integer between 1 and 5' };
        data.rating = rating;
    }
    if (has(directorId)) {
        const parsed = parseDirectorId(directorId);
        if (parsed === undefined) return { ok: false, error: 'invalid directorId' };
        data.directorId = parsed;
    }
    return { ok: true, data };
}

export type NewReviewFields = Required<Omit<ReviewFields, 'rating' | 'directorId'>> & {
    rating: number | null;
    directorId: number | null;
};

export function validateNewReview(body: Record<string, unknown>): Result<NewReviewFields> {
    const result = validateReviewFields(body, 'create');
    if (!result.ok) return result;
    const d = result.data;
    // create 모드는 위에서 필수 필드를 전부 확인했으므로 값이 반드시 있음
    return {
        ok: true,
        data: {
            content: d.content!,
            country: d.country!,
            shootingDate: d.shootingDate!,
            productType: d.productType!,
            location: d.location!,
            rating: d.rating ?? null,
            directorId: d.directorId ?? null,
        },
    };
}

export function validateGuestCredentials(name: unknown, password: unknown): Result<{ name: string; password: string }> {
    if (typeof name !== 'string' || typeof password !== 'string' || !name.trim() || !password) {
        return { ok: false, error: 'name and password are required' };
    }
    const trimmedName = name.trim();
    if (trimmedName.length > REVIEW_NAME_MAX) {
        return { ok: false, error: `name must be ${REVIEW_NAME_MAX} characters or fewer` };
    }
    if (!isStrongGuestPassword(password) || password.length > GUEST_PASSWORD_MAX) {
        return { ok: false, error: `password must be 4 to ${GUEST_PASSWORD_MAX} characters` };
    }
    return { ok: true, data: { name: trimmedName, password } };
}
