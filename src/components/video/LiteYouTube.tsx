'use client';

import { useState } from 'react';

/**
 * YouTube player that loads nothing from YouTube until the visitor clicks
 * (DSGVO-friendly, fast). The thumbnail is a real <img> with the title as alt,
 * so it also counts for image search; the iframe uses youtube-nocookie.
 */
export default function LiteYouTube({ id, title, priority = false }: { id: string; title: string; priority?: boolean }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[16px] bg-[#0E1118]">
      {play ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlay(true)} className="group absolute inset-0 h-full w-full" aria-label={`Video abspielen: ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt={title}
            loading={priority ? 'eager' : 'lazy'}
            className="h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
          />
          <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#FF0033] shadow-lg">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden>
              <path d="M8 5v14l11-7z" fill="#fff" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
