'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Wheel photo that tries every image the shops sent before giving up:
 * the shop's own URL first, then AWIN's proxied copy, then the next shop.
 * A picture that loads but is tiny (AWIN's 70×70 "No image available") counts
 * as failed. Plain <img>: shop hosts vary, so next/image would reject them.
 */
export default function WheelImage({
  sources,
  alt,
  className = '',
  eager = false,
}: {
  sources: (string | undefined | null)[];
  alt: string;
  className?: string;
  eager?: boolean;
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
  }, [src]);
  if (!src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/images/wheel-placeholder.svg" alt={alt} className={className} />;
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
      }}
    />
  );
}
