'use client';
import { useState } from 'react';
import { BackButton } from './product-actions';
import ImageGallery from './image-gallery';
import WeddingDetail from './wedding-detail';
import Accordion from './accordion';
type ProductImage = {
    id: number;
    url: string;
    zoomUrl?: string;
    thumbUrl: string | null;
    blurDataUrl?: string | null;
    order: number;
};
export default function ProductGalleryLayout({ product, section, isPackageProduct, weddingData, }: {
    product: {
        id: number;
        title: string;
        imageUrl: string | null;
        blurDataUrl?: string | null;
        images: ProductImage[];
    };
    section?: string;
    isPackageProduct: boolean;
    weddingData: {
        directors: React.ComponentProps<typeof WeddingDetail>['directors'];
        packages: React.ComponentProps<typeof WeddingDetail>['packages'];
    } | null;
}) {
    const firstDirectorId = weddingData?.directors[0]?.id ?? null;
    // 갤러리는 패키지가 아니라 작가(디렉터) 단위로 보여주는 게 기획 의도라, 첫 번째
    // 디렉터의 모든 패키지 이미지를 webUrl 기준 중복제거해서 합침 (wedding-detail.tsx와 동일 로직)
    const initialPackageImages = (() => {
        const seen = new Set<string>();
        const merged: NonNullable<typeof weddingData>['packages'][number]['images'] = [];
        for (const pkg of weddingData?.packages.filter((p) => p.directorId === firstDirectorId) ?? []) {
            for (const img of pkg.images) {
                if (seen.has(img.webUrl)) continue;
                seen.add(img.webUrl);
                merged.push(img);
            }
        }
        return merged;
    })();
    const [packageImages, setPackageImages] = useState<{
        id: number;
        webUrl: string;
        originalUrl: string;
        thumbUrl: string | null;
        blurDataUrl: string | null;
    }[]>(initialPackageImages);
    const hasPackageImages = packageImages.length > 0;
    const galleryImages: ProductImage[] = hasPackageImages
        ? packageImages.map((img, order) => ({
            id: img.id,
            url: img.webUrl,
            zoomUrl: img.originalUrl,
            thumbUrl: img.thumbUrl,
            blurDataUrl: img.blurDataUrl,
            order,
        }))
        : product.images;
    const galleryMainUrl = hasPackageImages ? null : product.imageUrl;
    const galleryMainBlur = hasPackageImages ? null : product.blurDataUrl;
    return (<div className="grid grid-cols-1 lg:grid-cols-2">
      
      <div className="hide-scroll lg:sticky lg:top-14 lg:h-[calc(100vh-56px)] lg:overflow-y-auto p-5 mb-6 lg:mb-0 lg:pl-16 lg:pt-0 lg:pb-8">
        <BackButton />
        <ImageGallery mainImageUrl={galleryMainUrl} mainBlurDataUrl={galleryMainBlur} images={galleryImages}/>
      </div>

      
      <div className="p-5 lg:px-14 lg:pt-6 lg:pb-16 pb-24">
        {isPackageProduct && weddingData ? (<WeddingDetail productId={product.id} title={product.title} section={section} packages={weddingData.packages} directors={weddingData.directors} onActiveImagesChange={setPackageImages}/>) : (<>
            <h1 className="text-xl font-bold leading-snug mb-6">{product.title}</h1>

            <div className="h-px bg-[black] mb-6"/>

            <div className="mb-6">
              <Accordion title="Booking Guide">
                <p>
                  Please book at least 2 weeks in advance. A 30% deposit is required at
                  the time of booking.
                </p>
              </Accordion>
              <Accordion title="Cancellation Policy">
                <p>
                  Within 7 days of booking: full refund · 7–14 days: 50% refund · After
                  14 days: no refund
                </p>
              </Accordion>
              <div className="border-t border-[black]"/>
            </div>
          </>)}
      </div>
    </div>);
}
