'use client';
import { useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
export type Product = {
    id: number;
    title: string;
    imageUrl: string | null;
    section?: string;
    number?: string | null;
    previewUrls?: string[];
};
// 페이지가 바뀌어도(클라이언트 이동) 받던 이미지가 중간에 정리되지 않도록 다 받을 때까지 참조를 잡아둠
const pendingPreloads = new Set<HTMLImageElement>();
// 카드를 누르는 순간 상세 페이지 첫 사진을 받기 시작해서, 상세 페이지 데이터를 받는 시간과 겹치게 함.
// 모바일은 어차피 상세에서 바로 받을 첫 장만, PC는 상세에서 어차피 전부 미리 받으므로 앞 3장
function preloadDetailImages(urls: string[]) {
    const isDesktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    for (const url of urls.slice(0, isDesktop ? 3 : 1)) {
        const img = new window.Image();
        pendingPreloads.add(img);
        img.onload = img.onerror = () => pendingPreloads.delete(img);
        img.src = url;
    }
}
function ImgBox() {
    return (<div style={{
            width: '100%',
            height: '100%',
            background: 'linear-gradient(110deg, #ececec 8%, #ddd 18%, #ececec 33%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.4s linear infinite',
        }}/>);
}
export default function ProductCard({ product }: {
    product: Product;
}) {
    const [loaded, setLoaded] = useState(false);
    const preloaded = useRef(false);
    function handlePointerDown() {
        if (preloaded.current || !product.previewUrls?.length)
            return;
        preloaded.current = true;
        preloadDetailImages(product.previewUrls);
    }
    return (<Link href={`/product/${product.id}`} className="product-card" style={{ cursor: 'pointer', display: 'block' }} onPointerDown={handlePointerDown}>
      <div style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '4/5',
            borderRadius: 6,
            overflow: 'hidden',
            marginBottom: 8,
        }}>
        {product.imageUrl ? (<>
            {!loaded && (<div style={{ position: 'absolute', inset: 0 }}>
                <ImgBox />
              </div>)}
            <Image src={product.imageUrl} alt={product.title} fill sizes="(max-width: 768px) 50vw, 25vw" className="card-img" style={{
                objectFit: 'cover',
                opacity: loaded ? 1 : 0,
                transition: 'opacity 0.3s ease',
            }} onLoad={() => setLoaded(true)}/>
          </>) : (<ImgBox />)}
      </div>
      <p className="card-title" style={{
            fontSize: 14,
            color: '#000',
            marginBottom: 3,
            lineHeight: 1.4,
            textAlign: 'center',
            letterSpacing: '0.5px',
        }}>
        {product.number}
      </p>
    </Link>);
}
