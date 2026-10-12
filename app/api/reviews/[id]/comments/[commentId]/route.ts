import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { canModifyReview } from '@/lib/review-auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { badRequest } from '@/lib/api-errors';
function parseId(id: string): number | null {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0)
        return null;
    return n;
}
export async function PATCH(request: NextRequest, props: {
    params: Promise<{
        id: string;
        commentId: string;
    }>;
}) {
    if (!checkRateLimit(`comment-modify:${getClientIp(request)}`, 20, 10 * 60 * 1000)) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    const { id: reviewIdParam, commentId } = await props.params;
    const id = parseId(commentId);
    const reviewId = parseId(reviewIdParam);
    if (id === null || reviewId === null) {
        return badRequest('reviews/:id/comments/:commentId', 'invalid id');
    }
    const comment = await prisma.comment.findUnique({ where: { id } });
    // 주소의 리뷰에 달린 댓글이 아니면 없는 것으로 처리 (다른 리뷰 주소로 댓글을 고치지 못하게)
    if (!comment || comment.deletedAt || comment.reviewId !== reviewId) {
        return NextResponse.json({ error: 'comment not found' }, { status: 404 });
    }
    let body: Record<string, any>;
    try {
        body = await request.json();
    }
    catch {
        return badRequest('reviews/:id/comments/:commentId', 'invalid JSON body');
    }
    const session = await auth();
    const allowed = await canModifyReview(comment, session, body.password);
    if (!allowed) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!body.content) {
        return badRequest('reviews/:id/comments/:commentId', 'content is required');
    }
    if (typeof body.content !== 'string' || body.content.length > 2000) {
        return badRequest('reviews/:id/comments/:commentId', 'content must be 2000 characters or fewer');
    }
    try {
        const updated = await prisma.comment.update({
            where: { id },
            data: { content: body.content },
        });
        const { password: _password, ...safeComment } = updated;
        return NextResponse.json(safeComment);
    }
    catch (e) {
        console.error('[PATCH /api/reviews/:id/comments/:commentId]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function DELETE(request: NextRequest, props: {
    params: Promise<{
        id: string;
        commentId: string;
    }>;
}) {
    if (!checkRateLimit(`comment-modify:${getClientIp(request)}`, 20, 10 * 60 * 1000)) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    const { id: reviewIdParam, commentId } = await props.params;
    const id = parseId(commentId);
    const reviewId = parseId(reviewIdParam);
    if (id === null || reviewId === null) {
        return badRequest('reviews/:id/comments/:commentId', 'invalid id');
    }
    const comment = await prisma.comment.findUnique({ where: { id } });
    // 주소의 리뷰에 달린 댓글이 아니면 없는 것으로 처리 (다른 리뷰 주소로 댓글을 고치지 못하게)
    if (!comment || comment.deletedAt || comment.reviewId !== reviewId) {
        return NextResponse.json({ error: 'comment not found' }, { status: 404 });
    }
    const body = await request.json().catch(() => ({}));
    const session = await auth();
    const allowed = await canModifyReview(comment, session, body.password);
    if (!allowed) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // 실제로 지우지 않고 내용만 비움 스키마가 parent onDelete: Cascade라서 행을 지우면 달린 답글까지 같이 지워짐
    try {
        await prisma.comment.update({
            where: { id },
            data: { deletedAt: new Date(), content: '' },
        });
        return NextResponse.json({ success: true });
    }
    catch (e) {
        console.error('[DELETE /api/reviews/:id/comments/:commentId]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
