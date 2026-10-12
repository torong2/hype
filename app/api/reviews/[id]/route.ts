import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { canModifyReview } from '@/lib/review-auth';
import { deleteFileFromR2 } from '@/lib/r2';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { badRequest } from '@/lib/api-errors';
import { stripPassword } from '@/lib/review-queries';
import { validateReviewFields } from '@/lib/review-validation';
function parseId(id: string): number | null {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0)
        return null;
    return n;
}
export async function PATCH(request: NextRequest, props: {
    params: Promise<{
        id: string;
    }>;
}) {
    if (!checkRateLimit(`review-modify:${getClientIp(request)}`, 15, 10 * 60 * 1000)) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    const { id } = await props.params;
    const reviewId = parseId(id);
    if (reviewId === null) {
        return badRequest('reviews/:id', 'invalid id');
    }
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
        return NextResponse.json({ error: 'review not found' }, { status: 404 });
    }
    let body: Record<string, any>;
    try {
        body = await request.json();
    }
    catch {
        return badRequest('reviews/:id', 'invalid JSON body');
    }
    const session = await auth();
    const allowed = await canModifyReview(review, session, body.password);
    if (!allowed) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const fields = validateReviewFields(body, 'update');
    if (!fields.ok) {
        return badRequest('reviews/:id', fields.error);
    }
    const { isFeatured } = body;
    // 우수 리뷰 지정은 master만 가능, 작성자 본인도 못 바꿈
    if (isFeatured !== undefined) {
        const isModerator = session?.user?.role === 'master';
        if (!isModerator || typeof isFeatured !== 'boolean') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
    }
    try {
        const { directorId } = fields.data;
        if (directorId != null && (await prisma.director.count({ where: { id: directorId } })) === 0) {
            return badRequest('reviews/:id', 'director not found');
        }
        // validateReviewFields는 요청에 들어온 필드만 담아서 돌려주므로 그대로 펼치면 부분 수정이 됨
        const updated = await prisma.review.update({
            where: { id: reviewId },
            data: {
                ...fields.data,
                ...(isFeatured !== undefined && { isFeatured }),
            },
        });
        const safeReview = stripPassword(updated);
        return NextResponse.json(safeReview);
    }
    catch (e) {
        console.error('[PATCH /api/reviews/:id]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function DELETE(request: NextRequest, props: {
    params: Promise<{
        id: string;
    }>;
}) {
    if (!checkRateLimit(`review-modify:${getClientIp(request)}`, 15, 10 * 60 * 1000)) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    const { id } = await props.params;
    const reviewId = parseId(id);
    if (reviewId === null) {
        return badRequest('reviews/:id', 'invalid id');
    }
    const review = await prisma.review.findUnique({
        where: { id: reviewId },
        include: { images: true },
    });
    if (!review) {
        return NextResponse.json({ error: 'review not found' }, { status: 404 });
    }
    const body = await request.json().catch(() => ({}));
    const session = await auth();
    const allowed = await canModifyReview(review, session, body.password);
    if (!allowed) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        // DB를 먼저 지우고 R2 파일은 그다음에 정리 (예전엔 R2를 먼저 지워서 DB 삭제가 실패하면 사진만 사라진 리뷰가 남았음)
        // R2 삭제가 실패하면 파일만 저장소에 남고 화면에는 영향 없음
        await prisma.review.delete({ where: { id: reviewId } });
        await Promise.all(review.images.map((img) => deleteFileFromR2(img.url).catch(() => { })));
        return NextResponse.json({ success: true });
    }
    catch (e) {
        console.error('[DELETE /api/reviews/:id]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
