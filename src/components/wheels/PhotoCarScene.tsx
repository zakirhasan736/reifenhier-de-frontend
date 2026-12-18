'use client';

import { useId, useState } from 'react';
import type { CarPhoto } from '@/libs/carPhotos';
import { licenseShort } from '@/libs/carPhotos';

/**
 * A real car photo with the shop's wheel photo laid over both wheels.
 * The rim grows or shrinks with the inch size inside the original tyre;
 * a dark tyre ring covers the original rim when the new rim is smaller.
 * The credit line is required by the photo's CC licence – keep it.
 */
export default function PhotoCarScene({
  photo,
  image,
  rimInch,
  label,
  onError,
}: {
  photo: CarPhoto;
  image?: string;
  rimInch: number;
  label?: string;
  onError?: () => void;
}) {
  const uid = useId().replace(/:/g, '');
  const [loaded, setLoaded] = useState(false);
  const { w, h } = photo;
  const scale = Math.max(0.8, Math.min(1.3, rimInch / photo.rimInch));

  return (
    <figure className="m-0">
      <div className="relative">
        {!loaded ? <div className="absolute inset-0 animate-pulse rounded-[12px] bg-[#E3E7EE]" aria-hidden /> : null}
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className={`block h-auto w-full rounded-[12px] transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
          role="img"
          aria-label={label || `${photo.make} ${photo.model} mit ${rimInch} Zoll Felgen`}
        >
          <defs>
            <radialGradient id={`${uid}-shade`} cx="0.5" cy="0.38" r="0.62">
              <stop offset="0.72" stopColor="#000" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity="0.38" />
            </radialGradient>
          </defs>
          <image
            href={photo.src}
            x={0}
            y={0}
            width={w}
            height={h}
            preserveAspectRatio="xMidYMid slice"
            onLoad={() => setLoaded(true)}
            onError={() => onError?.()}
          />
          {photo.wheels.map((s, i) => {
            const cx = s.x * w;
            const cy = s.y * h;
            const rx0 = s.rimRx * w;
            const ry0 = s.rimRy * h;
            const tyre = s.tyreRx * w;
            // new rim size, never bigger than the tyre allows
            const rx = Math.min(tyre * 0.9, rx0 * scale);
            const ry = rx * (ry0 / rx0);
            return (
              <g key={i}>
                {/* tyre rubber over the original rim */}
                <ellipse cx={cx} cy={cy} rx={Math.max(rx, rx0) + 1.5} ry={Math.max(ry, ry0) + 1.5} fill="#141518" />
                {image ? (
                  <>
                    <clipPath id={`${uid}-c${i}`}>
                      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
                    </clipPath>
                    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#E6E9EF" />
                    <image
                      href={image}
                      x={cx - rx * 1.08}
                      y={cy - ry * 1.08}
                      width={rx * 2.16}
                      height={ry * 2.16}
                      preserveAspectRatio="none"
                      clipPath={`url(#${uid}-c${i})`}
                    />
                  </>
                ) : (
                  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#9AA3AF" />
                )}
                <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${uid}-shade)`} />
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-1 truncate text-[10.5px] leading-snug text-[#6B6E76]">
        Foto:{' '}
        <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline decoration-dotted">
          {photo.author || 'Wikimedia Commons'}
        </a>
        ,{' '}
        <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline decoration-dotted">
          {licenseShort(photo.license)}
        </a>{' '}
        · Felgen digital eingesetzt
      </figcaption>
    </figure>
  );
}
