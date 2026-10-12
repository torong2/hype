import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
export async function GET() {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const notifications = await prisma.notification.findMany({
        where: { userId: session.user.id, isRead: false },
        orderBy: { createdAt: 'desc' },
        // 안 읽은 알림이 아무리 많아도 최근 100개만, 배지는 99개 넘으면 99+로 보여줌
        take: 100,
        include: {
            review: { select: { id: true, productType: true, location: true } },
            comment: { select: { id: true, content: true, authorName: true } },
        },
    });
    return NextResponse.json(notifications);
}
export async function PATCH() {
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await prisma.notification.updateMany({
        where: { userId: session.user.id, isRead: false },
        data: { isRead: true },
    });
    return NextResponse.json({ success: true });
}
