import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import bcrypt from 'bcryptjs';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { badRequest } from '@/lib/api-errors';
import { stripPassword } from '@/lib/review-queries';
import { validateNewReview, validateGuestCredentials } from '@/lib/review-validation';
import { ONBOARDING_REQUIRED, ONBOARDING_REQUIRED_MESSAGE } from '@/lib/onboarding';
export async function POST(request: NextRequest) {
    const ip = getClientIp(request);
    // 로그인 없이도 작성할 수 있어서 IP당 10분에 5개로 제한
    if (!checkRateLimit(`review:${ip}`, 5, 10 * 60 * 1000)) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    const session = await auth();
    let body: Record<string, any>;
    try {
        body = await request.json();
    }
    catch {
        return badRequest('reviews', 'invalid JSON body');
    }
    const fields = validateNewReview(body);
    if (!fields.ok) {
        return badRequest('reviews', fields.error);
    }
    const { content, country, shootingDate, productType, location, rating, directorId } = fields.data;
    let finalUserId: string | null = null;
    let finalName: string;
    let hashedPassword: string | null = null;
    if (session?.user?.id) {
        // 로그인 정보의 값은 오래됐을 수 있어서 DB 기준으로 확인
        const me = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isOnboarded: true } });
        if (!me?.isOnboarded) {
            return NextResponse.json({ error: ONBOARDING_REQUIRED_MESSAGE, code: ONBOARDING_REQUIRED }, { status: 403 });
        }
        finalUserId = session.user.id;
        finalName = session.user.name ?? '';
    }
    else {
        const guest = validateGuestCredentials(body.name, body.password);
        if (!guest.ok) {
            return badRequest('reviews', guest.error);
        }
        finalName = guest.data.name;
        hashedPassword = await bcrypt.hash(guest.data.password, 12);
    }
    try {
        if (directorId !== null && (await prisma.director.count({ where: { id: directorId } })) === 0) {
            return badRequest('reviews', 'director not found');
        }
        const review = await prisma.review.create({
            data: {
                content,
                name: finalName,
                country,
                shootingDate,
                productType,
                location,
                rating,
                password: hashedPassword,
                userId: finalUserId,
                directorId,
            },
        });
        const safeReview = stripPassword(review);
        return NextResponse.json(safeReview, { status: 201 });
    }
    catch (e) {
        console.error('[POST /api/reviews]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
