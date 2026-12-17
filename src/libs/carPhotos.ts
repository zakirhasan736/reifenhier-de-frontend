import type { BodyType } from '@/components/wheels/WheelPreview';
import { API_BASE } from '@/libs/autoApi';

/**
 * Real side-view car photos for the wheel preview.
 *
 * Every photo is a free-licence image from Wikimedia Commons (CC BY, CC BY-SA,
 * CC0 or public domain – never NC/ND). The licence requires the credit line
 * that PhotoCarScene prints under the picture, so `author`, `license`,
 * `licenseUrl` and `sourceUrl` are mandatory.
 *
 * Wheel positions are relative to the photo: x and rx as a share of the
 * width, y and ry as a share of the height. `rim` is the visible rim of the
 * original wheel (what we paint over), `tyre` the outer edge of the tyre.
 * `rimInch` is the original rim size, so a 19" wheel on a car shot on 17"
 * grows by 19/17 inside the same tyre.
 */
export type WheelSpot = {
  x: number;
  y: number;
  /** original rim radius (rx = share of width, ry = share of height) */
  rimRx: number;
  rimRy: number;
  /** tyre outer radius, share of width */
  tyreRx: number;
};

export type CarPhoto = {
  id: string;
  make: string;
  model: string;
  /** lowercase words that identify the model in rx_my_car / fitment names */
  match: string[];
  body: BodyType;
  src: string;
  w: number;
  h: number;
  rimInch: number;
  wheels: [WheelSpot, WheelSpot];
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
};

/** What /api/wheels/car-photos returns (photos approved in /ops → Autofotos). */
export type ApiCarPhoto = {
  key: string;
  make: string;
  model: string;
  url: string;
  pageUrl: string;
  width?: number;
  height?: number;
  license: string;
  licenseUrl?: string;
  artist: string;
  front: { x: number; y: number };
  rear: { x: number; y: number };
  r: number;
  squash?: number;
  rimR?: number;
  rimInch?: number;
  body?: BodyType;
};

/** API record → scene geometry (x/rx share of width, y/ry share of height). */
export function fromApi(p: ApiCarPhoto): CarPhoto {
  const w = p.width || 1280;
  const h = p.height || 800;
  const squash = p.squash || 1;
  const rimR = p.rimR || p.r * 0.66;
  const spot = (c: { x: number; y: number }): WheelSpot => ({
    x: c.x,
    y: c.y,
    rimRx: rimR,
    rimRy: (rimR * w * squash) / h,
    tyreRx: p.r,
  });
  return {
    id: p.key,
    make: p.make,
    model: p.model,
    // "Golf 7" also matches a visitor who picked just "Golf"
    match: Array.from(new Set([p.model, p.model.replace(/\s*(\d+|[IVX]+|mk\s?\d+|\(.*\))\s*$/i, '').trim()].filter(Boolean))),
    body: p.body || 'kompakt',
    src: p.url,
    w,
    h,
    rimInch: p.rimInch || 17,
    wheels: [spot(p.front), spot(p.rear)],
    author: p.artist,
    license: p.license,
    licenseUrl: p.licenseUrl || p.pageUrl,
    sourceUrl: p.pageUrl,
  };
}

/** Approved photos, loaded once per page view and shared by every preview. */
export let CAR_PHOTOS: CarPhoto[] = [];
let loading: Promise<CarPhoto[]> | null = null;
export function loadCarPhotos(): Promise<CarPhoto[]> {
  if (!loading) {
    loading = fetch(`${API_BASE}/api/wheels/car-photos`)
      .then(r => (r.ok ? r.json() : { photos: [] }))
      .then((j: { photos?: ApiCarPhoto[] }) => {
        CAR_PHOTOS = (j.photos || []).filter(p => p?.url && p.front && p.rear && p.r).map(fromApi);
        return CAR_PHOTOS;
      })
      .catch(() => (CAR_PHOTOS = []));
  }
  return loading;
}

const norm = (s = '') =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.]+/g, ' ')
    .trim();

/** Best photo for a make/model, or undefined when we have none. */
export function findCarPhoto(make?: string, model?: string): CarPhoto | undefined {
  if (!make && !model) return undefined;
  const mk = norm(make);
  const md = ` ${norm(model)} `;
  return CAR_PHOTOS.find(
    p => (!mk || norm(p.make).split(' ')[0] === mk.split(' ')[0] || mk.includes(norm(p.make))) && p.match.some(m => md.includes(` ${norm(m)} `)),
  );
}

export function carPhotoById(id?: string | null): CarPhoto | undefined {
  return id ? CAR_PHOTOS.find(p => p.id === id) : undefined;
}

/** Short licence name for the credit line, e.g. "CC BY-SA 4.0". */
export function licenseShort(l: string) {
  return l.replace(/^Creative Commons /i, 'CC ').trim();
}
