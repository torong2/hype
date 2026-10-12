'use client';
import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { resizeImageFile } from '@/lib/client-image-resize';
import { moveItem } from '@/lib/admin/reorder';
const MAX_HERO = 6;
export default function HeroPanel({ brand }: {
    brand: 'wedding' | 'snap';
}) {
    const heroKey = brand === 'wedding' ? 'hero_wedding' : 'hero_snap';
    const inputRef = useRef<HTMLInputElement>(null);
    const [images, setImages] = useState<string[]>([]);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/images', { signal: controller.signal })
            .then((r) => {
            if (!r.ok)
                throw new Error('Failed to load images');
            return r.json();
        })
            .then((d: Record<string, unknown>) => {
            const hero = d[heroKey];
            setImages(Array.isArray(hero) ? (hero as string[]) : []);
        })
            .catch((e: Error) => {
            if (e.name !== 'AbortError')
                setError('Failed to load images.');
        });
        return () => controller.abort();
    }, [heroKey]);
    async function handleFiles(files: FileList) {
        const remaining = MAX_HERO - images.length;
        if (remaining <= 0) {
            setError(`Maximum ${MAX_HERO} images reached.`);
            return;
        }
        const toUpload = Array.from(files).slice(0, remaining);
        setError(null);
        setUploading(true);
        // 중간에 하나가 실패해도 앞에서 서버에 올라간 사진은 화면에 붙임 (예전엔 하나 실패하면 전부 안 보이다가 새로고침해야 보였음)
        const uploaded: string[] = [];
        try {
            for (const file of toUpload) {
                const resized = await resizeImageFile(file);
                const fd = new FormData();
                fd.append('key', heroKey);
                fd.append('image', resized);
                const res = await fetch('/api/images', { method: 'POST', body: fd });
                const data: unknown = await res.json();
                if (!res.ok) {
                    const msg = typeof data === 'object' && data !== null && 'error' in data
                        ? String((data as {
                            error: unknown;
                        }).error)
                        : 'Upload failed';
                    throw new Error(msg);
                }
                uploaded.push((data as {
                    imageUrl: string;
                }).imageUrl);
            }
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'Upload failed');
        }
        finally {
            setImages((prev) => [...prev, ...uploaded]);
            setUploading(false);
        }
    }
    async function handleMove(index: number, dir: -1 | 1) {
        const reordered = moveItem(images, index, dir);
        if (reordered === images)
            return;
        const prev = images;
        setImages(reordered);
        try {
            const res = await fetch('/api/images', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: heroKey, urls: reordered }),
            });
            if (!res.ok)
                throw new Error('Reorder failed');
        }
        catch (e) {
            setImages(prev);
            setError(e instanceof Error ? e.message : 'Reorder failed');
        }
    }
    async function handleDelete(index: number) {
        if (!confirm('Delete this image?'))
            return;
        setError(null);
        try {
            // 순서 번호가 아니라 사진 주소로 지움, 다른 탭에서 순서가 바뀌었어도 보고 있는 그 사진이 지워지게
            const url = images[index];
            const res = await fetch(`/api/images?key=${heroKey}&url=${encodeURIComponent(url)}`, {
                method: 'DELETE',
            });
            if (!res.ok)
                throw new Error('Delete failed');
            setImages((prev) => prev.filter((u) => u !== url));
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'Delete failed');
        }
    }
    return (<div>
      
      <div style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            marginBottom: 28,
            paddingBottom: 20,
            borderBottom: '1px solid #000',
        }}>
        <div>
          <p style={{
            fontSize: 10,
            letterSpacing: '2px',
            color: '#5a5a5a',
            fontWeight: 600,
            marginBottom: 6,
        }}>
            {brand === 'wedding' ? 'HYPE WEDDING' : 'HYPE SNAP'}
          </p>
          <h2 style={{
            fontSize: 22,
            fontWeight: 700,
            color: '#000',
            letterSpacing: '-0.3px',
        }}>
            Hero Images
          </h2>
          <p style={{ fontSize: 12, color: '#000', marginTop: 4 }}>
            Up to {MAX_HERO} images · shown as swipe carousel on main page
          </p>
        </div>
        <span style={{
            fontSize: 12,
            color: '#5a5a5a',
            fontWeight: 600,
            background: '#f7f7f7',
            border: '1px solid #000',
            borderRadius: 20,
            padding: '4px 14px',
        }}>
          {images.length} / {MAX_HERO}
        </span>
      </div>

      {error && (<div style={{
                background: '#f6f6f6',
                border: '1px solid #dadada',
                borderRadius: 8,
                padding: '10px 14px',
                marginBottom: 20,
                fontSize: 13,
                color: '#5c5c5c',
            }}>
          {error}
        </div>)}

      
      <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 14,
            marginBottom: 24,
        }}>
        {Array.from({ length: MAX_HERO }).map((_, i) => {
            const url = images[i];
            return (<div key={i} style={{
                    position: 'relative',
                    aspectRatio: '3/4',
                    borderRadius: 10,
                    overflow: 'hidden',
                    backgroundColor: '#fff',
                    border: url ? '1.5px solid #000' : '1.5px dashed #d6d6d6',
                    boxShadow: url ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                }}>
              {url && typeof url === 'string' ? (<>
                  {URL.canParse(url) && (<Image src={url} alt={`hero-${i}`} fill sizes="200px" quality={20} style={{ objectFit: 'cover' }}/>)}
                  <span style={{
                        position: 'absolute',
                        top: 6,
                        left: 6,
                        minWidth: 18,
                        height: 18,
                        padding: '0 4px',
                        borderRadius: 9,
                        background: 'rgba(0,0,0,0.6)',
                        color: '#fff',
                        fontSize: 10,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backdropFilter: 'blur(4px)',
                    }}>
                    {i + 1}
                  </span>
                  <button onClick={() => handleDelete(i)} style={{
                        position: 'absolute',
                        top: 6,
                        right: 6,
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: 'rgba(0,0,0,0.6)',
                        color: '#fff',
                        fontSize: 13,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        border: 'none',
                        backdropFilter: 'blur(4px)',
                    }}>
                    ×
                  </button>
                  <div style={{
                        position: 'absolute',
                        bottom: 6,
                        right: 6,
                        display: 'flex',
                        gap: 4,
                    }}>
                    <button onClick={() => handleMove(i, -1)} disabled={i === 0} style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: 'rgba(0,0,0,0.6)',
                        color: '#fff',
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: i === 0 ? 'default' : 'pointer',
                        opacity: i === 0 ? 0.35 : 1,
                        border: 'none',
                        backdropFilter: 'blur(4px)',
                    }}>
                      ◀
                    </button>
                    <button onClick={() => handleMove(i, 1)} disabled={i === images.length - 1} style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: 'rgba(0,0,0,0.6)',
                        color: '#fff',
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: i === images.length - 1 ? 'default' : 'pointer',
                        opacity: i === images.length - 1 ? 0.35 : 1,
                        border: 'none',
                        backdropFilter: 'blur(4px)',
                    }}>
                      ▶
                    </button>
                  </div>
                </>) : (<div style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        color: '#000',
                    }}>
                  {i < images.length || uploading ? (<div style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            border: '2px solid #000',
                            borderTopColor: '#acacac',
                            animation: 'spin 0.7s linear infinite',
                        }}/>) : (<>
                      <span style={{ fontSize: 18, opacity: 0.3 }}>+</span>
                      <span style={{ fontSize: 10, letterSpacing: '0.5px' }}>
                        Empty
                      </span>
                    </>)}
                </div>)}
            </div>);
        })}
      </div>

      
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple style={{ display: 'none' }} onChange={(e) => {
            if (e.target.files)
                handleFiles(e.target.files);
            e.target.value = '';
        }}/>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <button onClick={() => inputRef.current?.click()} disabled={uploading || images.length >= MAX_HERO} style={{
            padding: '10px 22px',
            background: '#000',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            letterSpacing: '0.5px',
            boxShadow: '0 2px 8px rgba(172,172,172,0.3)',
        }}>
          {uploading ? 'Uploading...' : '+ Add Images'}
        </button>
        <span style={{ fontSize: 12, color: '#000' }}>
          JPG, PNG, WEBP, GIF · max 10 MB
        </span>
      </div>
    </div>);
}
