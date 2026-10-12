export const revalidate = 60;
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { isMagazineMaster } from '@/lib/magazine-auth';
import Header from '@/components/header';
import { SyncBrand } from '@/components/brand-context';
import HomeFooter from '@/app/_components/home-footer';
import MagazineDetailView from '@/components/magazine-detail-view';
import type { Metadata } from 'next';
type Props = {
    params: Promise<{
        id: string;
    }>;
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const magazine = await prisma.magazine.findUnique({
        where: { id: Number(id), published: true },
    });
    if (!magazine)
        return { title: 'Not Found' };
    return {
        title: magazine.title,
        // content는 에디터 HTML이라 그대로 자르면 검색 결과, 공유 미리보기에 태그가 보여서 태그를 빼고 자름
        description: magazine.content.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160),
    };
}
export default async function MagazineDetailPage({ params }: Props) {
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isInteger(idNum) || idNum <= 0)
        notFound();
    const magazine = await prisma.magazine.findUnique({
        where: { id: idNum },
        include: { images: { orderBy: { order: 'asc' } } },
    });
    if (!magazine)
        notFound();
    const session = await auth();
    const isMaster = isMagazineMaster(session);
    if (!magazine.published && !isMaster)
        notFound();
    return (<div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <SyncBrand brand="hype-wedding"/>
      <Header brand="hype-wedding"/>
      <div style={{ flex: 1 }}>
        <MagazineDetailView magazine={magazine} backHref="/editorial" editHref={isMaster ? `/editorial/edit/${magazine.id}` : undefined}/>
      </div>
      <HomeFooter />
    </div>);
}
