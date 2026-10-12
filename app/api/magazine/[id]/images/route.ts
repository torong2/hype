import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { uploadToR2, deleteFileFromR2 } from '@/lib/r2';
import { auth } from '@/auth';
import { isMagazineMaster } from '@/lib/magazine-auth';
import { validateAndCompressImage, ImageProcessingError as ImageValidationError } from '@/lib/validate-image';
import { checkRateLimit } from '@/lib/rate-limit';
// 예전엔 /editorial/[id]/images에 있어서 미들웨어(/api/:path*)의 Origin 검사를 안 거쳤음, /api 아래로 옮김
const R2_PUBLIC_BASE_URL = process.env.R2_PUBLIC_BASE_URL ?? '';
function parseId(id: string): number | null {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0)
        return null;
    return n;
}
async function processFile(file: File, idNum: number, tag: string): Promise<string> {
    const compress = await validateAndCompressImage(file);
    const filename = `magazine_${tag}_${idNum}_${crypto.randomUUID()}.webp`;
    try {
        await uploadToR2(filename, compress);
    }
    catch {
        throw new ImageValidationError('Upload failed', 500);
    }
    return `${R2_PUBLIC_BASE_URL}/${filename}`;
}
export async function POST(request: NextRequest, props: {
    params: Promise<{
        id: string;
    }>;
}) {
    const session = await auth();
    if (!isMagazineMaster(session)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!checkRateLimit(`magazine-upload:${session!.user!.id}`, 60, 10 * 60 * 1000)) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }
    const { id } = await props.params;
    const idNum = parseId(id);
    if (idNum === null) {
        return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }
    if (!R2_PUBLIC_BASE_URL) {
        return NextResponse.json({ error: 'Storage not configured' }, { status: 500 });
    }
    let formData: FormData;
    try {
        formData = await request.formData();
    }
    catch {
        return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
    }
    const coverFile = formData.get('cover') as File | null;
    const files = formData.getAll('images') as File[];
    if ((!coverFile || coverFile.size === 0) && files.length === 0) {
        return NextResponse.json({ error: 'No images provided' }, { status: 400 });
    }
    try {
        let coverUrl: string | null = null;
        if (coverFile && coverFile.size > 0) {
            coverUrl = await processFile(coverFile, idNum, 'cover');
            await prisma.magazine.update({
                where: { id: idNum },
                data: { imageUrl: coverUrl },
            });
        }
        let nextOrder = await prisma.magazineImage.count({
            where: { magazineId: idNum },
        });
        const saved: {
            id: number;
            url: string;
            order: number;
        }[] = [];
        for (const file of files) {
            const url = await processFile(file, idNum, 'detail');
            const image = await prisma.magazineImage.create({
                data: { magazineId: idNum, url, order: nextOrder },
            });
            nextOrder += 1;
            saved.push(image);
        }
        return NextResponse.json({ coverUrl, images: saved }, { status: 201 });
    }
    catch (e) {
        if (e instanceof ImageValidationError) {
            return NextResponse.json({ error: e.message }, { status: e.status });
        }
        console.error('[POST /editorial/:id/images]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function PATCH(request: NextRequest, props: {
    params: Promise<{
        id: string;
    }>;
}) {
    const session = await auth();
    if (!isMagazineMaster(session)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await props.params;
    const idNum = parseId(id);
    if (idNum === null) {
        return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }
    const body = await request.json().catch(() => null);
    const order = body?.order;
    if (!Array.isArray(order) || order.some((o) => typeof o?.id !== 'number' || typeof o?.order !== 'number')) {
        return NextResponse.json({ error: 'Invalid order payload' }, { status: 400 });
    }
    try {
        await prisma.$transaction(order.map(({ id: imageId, order: nextOrder }: {
            id: number;
            order: number;
        }) => prisma.magazineImage.update({
            where: { id: imageId, magazineId: idNum },
            data: { order: nextOrder },
        })));
        return NextResponse.json({ ok: true });
    }
    catch (e) {
        console.error('[PATCH /editorial/:id/images]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function DELETE(request: NextRequest, props: {
    params: Promise<{
        id: string;
    }>;
}) {
    const session = await auth();
    if (!isMagazineMaster(session)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await props.params;
    const idNum = parseId(id);
    if (idNum === null) {
        return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    }
    const { searchParams } = new URL(request.url);
    const imageId = parseId(searchParams.get('imageId') ?? '');
    if (imageId === null) {
        return NextResponse.json({ error: 'Invalid imageId' }, { status: 400 });
    }
    try {
        const image = await prisma.magazineImage.findUniqueOrThrow({
            where: { id: imageId, magazineId: idNum },
        });
        await prisma.magazineImage.delete({
            where: { id: imageId, magazineId: idNum },
        });
        await deleteFileFromR2(image.url).catch(() => { });
        return NextResponse.json({ ok: true });
    }
    catch (e) {
        if (typeof e === 'object' &&
            e !== null &&
            'code' in e &&
            (e as {
                code: unknown;
            }).code === 'P2025') {
            return NextResponse.json({ error: 'Image not found' }, { status: 404 });
        }
        console.error('[DELETE /editorial/:id/images]', e);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
