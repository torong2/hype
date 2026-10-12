'use client';
import { useState, useEffect, useRef, useMemo } from 'react';
import Image from 'next/image';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, } from 'lucide-react';
import { useIsMobile } from '@/hooks/useIsMobile';
const THUMB_STEP = 72;
type ProductImage = {
    id: number;
    url: string;
    zoomUrl?: string;
    thumbUrl?: string | null;
    blurDataUrl?: string | null;
    order: number;
};
export default function ImageGallery({ mainImageUrl, mainBlurDataUrl, images, }: {
    mainImageUrl: string | null;
    mainBlurDataUrl?: string | null;
    images: ProductImage[];
}) {
    const isMobile = useIsMobile(1024);
    // 렌더마다 새 배열을 만들면 이걸 의존하는 effect(선택 초기화, 미리 받기)가 매번 다시 돌기 때문에 memo
    const allImages = useMemo(() => [
        ...(mainImageUrl
            ? [
                {
                    id: 0,
                    url: mainImageUrl,
                    zoomUrl: mainImageUrl,
                    thumbUrl: null,
                    blurDataUrl: mainBlurDataUrl ?? null,
                    description: '',
                    order: -1,
                },
            ]
            : []),
        ...images,
    ], [mainImageUrl, mainBlurDataUrl, images]);
    // 브라우저 캐시에 이미 있는 이미지는 <img>의 onLoad가 첫 페인트 전에 거의
    // 즉시 발동해서, opacity transition이 애니메이션할 시간도 없이 블러가 한
    // 프레임 번쩍였다가 뚝 끊기듯 원본으로 바뀌어 보임 그래서 렌더 전에
    // 캐시 여부를 동기적으로 확인해서, 캐시된 이미지는 블러 자체를 건너뜀
    function isCached(url: string): boolean {
        if (typeof window === 'undefined') return false;
        const probe = new window.Image();
        probe.src = url;
        return probe.complete;
    }
    const [selected, setSelected] = useState<string | null>(allImages[0]?.url ?? null);
    const [selectedZoomUrl, setSelectedZoomUrl] = useState<string | null>(allImages[0]?.zoomUrl ?? allImages[0]?.url ?? null);
    const [selectedBlur, setSelectedBlur] = useState<string | null>(allImages[0]?.blurDataUrl ?? null);
    const [mainLoaded, setMainLoaded] = useState(() => allImages[0] ? isCached(allImages[0].url) : false);
    // 클릭할 때마다 바뀌는 mainLoaded와 달리, 갤러리(작가)가 바뀔 때만 리셋되는 "첫 사진 표시 완료" 표시
    const [firstLoaded, setFirstLoaded] = useState(mainLoaded);
    const [zoomOpen, setZoomOpen] = useState(false);
    // 확대 화면이 열려 있는 동안 Esc로 닫고, 뒤 페이지가 같이 스크롤되지 않게 막음
    useEffect(() => {
        if (!zoomOpen)
            return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape')
                setZoomOpen(false);
        };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [zoomOpen]);
    const trackRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const first = allImages[0];
        const cached = first ? isCached(first.url) : false;
        setSelected(first?.url ?? null);
        setSelectedZoomUrl(first?.zoomUrl ?? first?.url ?? null);
        setSelectedBlur(first?.blurDataUrl ?? null);
        setMainLoaded(cached);
        setFirstLoaded(cached);
    }, [allImages]);
    // PC에서만: 첫 사진이 뜬 뒤 나머지 메인 이미지를 미리 받아 브라우저 캐시에 넣어둠 → 썸네일 클릭 시 바로 표시.
    // 아직 안 받은 사진을 클릭하면 새로 받기를 멈춰서 그 사진에 대역폭을 몰아주고, 뜨고 나면 그 다음 사진부터 이어서 받음.
    // 모바일(터치 기기)·데이터 절약 모드는 데이터 부담 때문에 하지 않음
    const prefetchRef = useRef<{ paused: boolean; cursor: number; order: string[]; resume: () => void } | null>(null);
    useEffect(() => {
        if (!firstLoaded)
            return;
        const isDesktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
        if (!isDesktop || saveData)
            return;
        const CONCURRENCY = 3;
        // 사진이 아주 많은 갤러리에서 PC라도 과하게 받지 않도록 상한 (현재 최대 갤러리는 26장)
        const MAX_PREFETCH = 30;
        const order = allImages.map((img) => img.url);
        const done = new Set<string>();
        const inFlight = new Map<string, HTMLImageElement>();
        let cancelled = false;
        const state = { paused: false, cursor: 0, order, resume: pump };
        function pump() {
            while (!cancelled && !state.paused && inFlight.size < CONCURRENCY && done.size + inFlight.size < MAX_PREFETCH) {
                let next: string | undefined;
                for (let i = 0; i < order.length; i++) {
                    const url = order[(state.cursor + i) % order.length];
                    if (!done.has(url) && !inFlight.has(url)) {
                        next = url;
                        break;
                    }
                }
                if (!next)
                    return;
                const url = next;
                const preload = new window.Image();
                inFlight.set(url, preload);
                preload.fetchPriority = 'low';
                preload.onload = preload.onerror = () => {
                    inFlight.delete(url);
                    done.add(url);
                    pump();
                };
                preload.src = url;
            }
        }
        prefetchRef.current = state;
        pump();
        return () => {
            cancelled = true;
            // 작가가 바뀌거나 페이지를 떠날 때 받고 있던 이전 사진은 취소해서 새 사진에 대역폭을 넘겨줌
            for (const preload of inFlight.values()) {
                preload.onload = preload.onerror = null;
                preload.src = '';
            }
            inFlight.clear();
            if (prefetchRef.current === state)
                prefetchRef.current = null;
        };
    }, [firstLoaded, allImages]);
    function resumePrefetch() {
        const state = prefetchRef.current;
        if (state?.paused) {
            state.paused = false;
            state.resume();
        }
    }
    function selectImage(img: { url: string; zoomUrl?: string; blurDataUrl?: string | null }) {
        const cached = isCached(img.url);
        setSelected(img.url);
        setSelectedZoomUrl(img.zoomUrl ?? img.url);
        setSelectedBlur(img.blurDataUrl ?? null);
        setMainLoaded(cached);
        const state = prefetchRef.current;
        if (!state)
            return;
        if (cached) {
            // 안 받은 사진을 눌러 멈춘 상태에서 이미 받아둔 사진으로 바꾸면, 앞 사진의 onLoad는 오지 않으므로 여기서 재개
            resumePrefetch();
            return;
        }
        state.paused = true;
        state.cursor = (state.order.indexOf(img.url) + 1) % state.order.length;
    }
    function scrollByStep(dir: -1 | 1) {
        const el = trackRef.current;
        if (!el)
            return;
        if (isMobile) {
            el.scrollBy({ left: dir * THUMB_STEP, behavior: 'smooth' });
        }
        else {
            el.scrollBy({ top: dir * THUMB_STEP, behavior: 'smooth' });
        }
    }
    return (<div className="flex flex-col-reverse gap-3 lg:relative lg:block">
      
      {allImages.length > 0 && (<div className="flex flex-row items-center gap-1 flex-shrink-0 lg:flex-col lg:w-16 lg:absolute lg:right-0 lg:top-0 lg:h-full">
          <button type="button" onClick={() => scrollByStep(-1)} aria-label="Previous thumbnail" className="shrink-0 flex items-center justify-center bg-none p-1 cursor-pointer text-black">
            {isMobile ? <ChevronLeft size={18}/> : <ChevronUp size={18}/>}
          </button>

          <div ref={trackRef} className="hide-scroll flex flex-row gap-2 overflow-auto lg:flex-col lg:flex-1 lg:min-h-0" style={{ paddingLeft: 3, paddingRight: 3 }}>
            {allImages.map((img) => (<button key={img.id} onClick={() => selectImage(img)} className="shrink-0 rounded-lg overflow-hidden relative cursor-pointer bg-none p-0" style={{
                    width: 64,
                    height: 64,
                }}>
                {/* thumbUrl은 R2에 이미 작게 만들어둔 파일이라 서버 변환(/_next/image)을 거치지 않고 바로 받음.
                    서버를 거치면 해외 Cloudflare ↔ 한국 서버 왕복이 생겨 썸네일 하나에 1~3초 걸렸음 */}
                <Image src={img.thumbUrl ?? img.url} alt="thumbnail" fill sizes="64px" unoptimized={!!img.thumbUrl} style={{ objectFit: 'cover' }}/>
              </button>))}
          </div>

          <button type="button" onClick={() => scrollByStep(1)} aria-label="Next thumbnail" className="shrink-0 flex items-center justify-center bg-none p-1 cursor-pointer text-black">
            {isMobile ? <ChevronRight size={18}/> : <ChevronDown size={18}/>}
          </button>
        </div>)}

      
      <div className="relative overflow-hidden bg-white mx-auto w-[90%] lg:mx-0 lg:w-[calc(100%-80px)]">
        {selected ? (<>
            {selectedBlur && (<img src={selectedBlur} alt="" aria-hidden style={{
                    width: '100%', height: 'auto',
                    filter: 'blur(16px)', transform: 'scale(1.1)', opacity: mainLoaded ? 0 : 1, transition: 'opacity 0.2s ease-out',
                }}/>)}
            <button type="button" onClick={() => setZoomOpen(true)} aria-label="Zoom image" className="block w-full bg-none p-0 cursor-zoom-in">
              <Image key={selected} src={selected} alt="product" width={900} height={1200} unoptimized priority onLoad={() => {
                    setMainLoaded(true);
                    setFirstLoaded(true);
                    resumePrefetch();
                }} onError={resumePrefetch} style={{
                        width: '100%', height: 'auto', position: selectedBlur ? 'absolute' : 'static', inset: 0,
                        opacity: selectedBlur && !mainLoaded ? 0 : 1, transition: 'opacity 0.2s ease-in',
                    }}/>
            </button>
          </>) : (<div className="w-full" style={{
                aspectRatio: '3/4',
                background: 'linear-gradient(110deg, rgb(236, 236, 236) 8%, rgb(221, 221, 221) 18%, rgb(236, 236, 236) 33%) 0% 0% / 200% 100%',
            }}/>)}
      </div>

      {zoomOpen && selectedZoomUrl && (<div onClick={() => setZoomOpen(false)} role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out">
          <img src={selectedZoomUrl} alt="product zoomed" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}/>
        </div>)}
    </div>);
}
