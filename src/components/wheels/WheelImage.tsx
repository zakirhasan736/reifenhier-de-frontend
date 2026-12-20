'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Wheel photo that tries every image the shops sent before giving up:
 * the shop's own URL first, then AWIN's proxied copy, then the next shop.
 * A picture that loads but is tiny (AWIN's 70×70 "No image available") counts
 * as failed. If no photo of this product loads, a text note is shown —
 * never a generic or drawn wheel. Plain <img>: shop hosts vary, so next/image would reject them.
 */
export default function WheelImage({
  sources,
  alt,
  className = '',
  eager = false,
  onResolved,
}: {
  sources: (string | undefined | null)[];
  alt: string;
  className?: string;
  eager?: boolean;
  /** the product photo that actually loaded (e.g. for the car preview) */
  onResolved?: (src: string) => void;
}) {
  const list = useMemo(() => [...new Set(sources.filter((s): s is string => !!s && /^https?:\/\//.test(s)))], [sources]);
  const [i, setI] = useState(0);
  const src = list[i];
  const ref = useRef<HTMLImageElement>(null);
  // The server-rendered <img> may finish (or fail) before React hydrates and
  // its onLoad/onError never fire — check the finished image once mounted.
  useEffect(() => {
    const img = ref.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth === 0 || (img.naturalWidth <= 80 && img.naturalHeight <= 80)) setI(n => n + 1);
    else if (src) onResolved?.(src);
  }, [src, onResolved]);
  if (!src) {
    // Never a drawn or stock wheel: only this product's own photos are shown.
    return (
      <span role="img" aria-label={`${alt} – kein Produktbild`} className="flex h-full min-h-[80px] w-full items-center justify-center text-center text-[12px] font-medium text-[#8A8F9C]">
        Kein Produktbild
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={src}
      ref={ref}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setI(n => n + 1)}
      onLoad={e => {
        const img = e.currentTarget;
        if (img.naturalWidth > 0 && img.naturalWidth <= 80 && img.naturalHeight <= 80) setI(n => n + 1);
        else onResolved?.(src);
      }}
    />
  );
}
