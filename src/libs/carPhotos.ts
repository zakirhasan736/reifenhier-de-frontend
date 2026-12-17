import type { BodyType } from '@/components/wheels/WheelPreview';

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

/** Filled from the reviewed Commons photos (see PR description). */
export const CAR_PHOTOS: CarPhoto[] = [];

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
