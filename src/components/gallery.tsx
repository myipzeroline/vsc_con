'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { responsive, SIZES } from '@/lib/images';

export function Gallery({ images, title, alts = {} }: { images: string[]; title: string; alts?: Record<string, string> }) {
  const alt = (src: string, i: number) => alts[src]?.trim() || `${title} ภาพที่ ${i + 1}`;
  const [active, setActive] = useState(0);
  const [limit, setLimit] = useState(12);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const d = dialog.current;
    const close = () => { document.body.style.overflow = ''; opener.current?.focus(); };
    d?.addEventListener('close', close);
    return () => { d?.removeEventListener('close', close); document.body.style.overflow = ''; };
  }, []);

  const go = (step: number) => setActive(i => (i + step + images.length) % images.length);
  const open = (index: number, button: HTMLButtonElement) => {
    opener.current = button;
    setActive(index);
    dialog.current?.showModal();
    document.body.style.overflow = 'hidden';
  };

  return (
    <>
      <div className="gallery">
        {images.slice(0, limit).map((src, i) => (
          <button key={src + i} type="button" onClick={e => open(i, e.currentTarget)} aria-label={`ดูภาพที่ ${i + 1} จาก ${images.length}`}>
            <img {...responsive(src, SIZES.half)} alt={alt(src, i)} loading="lazy" />
          </button>
        ))}
      </div>
      {limit < images.length && (
        <div className="more"><button type="button" className="btn" onClick={() => setLimit(limit + 24)}>ดูภาพเพิ่มอีก {images.length - limit} ภาพ</button></div>
      )}
      <dialog ref={dialog} className="lightbox" aria-label={`ภาพ ${title}`}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
        onKeyDown={e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>
        <button type="button" className="lightbox__close" onClick={() => dialog.current?.close()} aria-label="ปิดภาพ"><X /></button>
        <button type="button" onClick={() => go(-1)} aria-label="ภาพก่อนหน้า"><ChevronLeft /></button>
        <img src={images[active]} alt={alt(images[active], active)} />
        <button type="button" onClick={() => go(1)} aria-label="ภาพถัดไป"><ChevronRight /></button>
        <span className="lightbox__count">{active + 1} / {images.length}</span>
      </dialog>
    </>
  );
}
