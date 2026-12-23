/** Wheels (Felgen / Kompletträder): types, API calls and labels. */
import { API_BASE } from '@/libs/autoApi';

export type WheelOffer = {
  vendor: string;
  vendor_id: string;
  vendor_logo?: string;
  price: number;
  in_stock?: boolean;
  delivery_time?: string;
  delivery_cost?: string;
  payment_icons?: string[];
  affiliate_product_cloak_url?: string;
  spot?: string;
  extra?: boolean;
};

export type WheelType = 'alu' | 'stahl' | 'komplettrad';

export type WheelCardData = {
  _id: string;
  slug: string;
  name: string;
  brand: string;
  design?: string;
  type: WheelType;
  color?: string;
  colorGroup?: string;
  finish?: string;
  width: number;
  diameter: number;
  et?: number;
  pcdLabel?: string;
  centerBore?: number;
  tyreSize?: string;
  certificate?: string;
  image?: string;
  images?: string[];
  minPrice: number;
  maxPrice?: number;
  offerCount: number;
  inStock?: boolean;
  offers: WheelOffer[];
  /** lowest price per day: [[YYYY-MM-DD, price]] */
  price_trend?: { points?: [string, number][] } | null;
};

export type WheelDetail = WheelCardData & {
  description?: string;
  loadKg?: number;
  bolts?: number;
  pcd?: number;
  ean?: string;
  updatedAt?: string;
  highlight_offers?: { vendor: string; vendor_id?: string; price?: number; spot: string }[];
};

export type Facet = { value: string | number; count: number };
export type WheelFacets = {
  diameter: Facet[];
  width: Facet[];
  pcd: Facet[];
  brand: Facet[];
  color: Facet[];
  type: Facet[];
  et: { min: number | null; max: number | null };
  price: { min: number | null; max: number | null };
};

export type WheelList = { total: number; page: number; limit: number; wheels: WheelCardData[]; facets: WheelFacets | null };

export const WHEEL_FILTER_KEYS = ['diameter', 'width', 'pcd', 'et_min', 'et_max', 'hub', 'brand', 'color', 'type', 'price_max', 'in_stock', 'q', 'sort', 'page'] as const;
export type WheelQuery = Partial<Record<(typeof WHEEL_FILTER_KEYS)[number], string>>;

export const EMPTY_FACETS: WheelFacets = {
  diameter: [],
  width: [],
  pcd: [],
  brand: [],
  color: [],
  type: [],
  et: { min: null, max: null },
  price: { min: null, max: null },
};

export function toQueryString(q: WheelQuery, extra: Record<string, string> = {}) {
  const sp = new URLSearchParams();
  for (const k of WHEEL_FILTER_KEYS) {
    const v = q[k];
    if (v !== undefined && v !== '') sp.set(k, v);
  }
  for (const [k, v] of Object.entries(extra)) sp.set(k, v);
  return sp.toString();
}

export function pickWheelQuery(sp: Record<string, string | string[] | undefined>): WheelQuery {
  const out: WheelQuery = {};
  for (const k of WHEEL_FILTER_KEYS) {
    const v = sp[k];
    const s = Array.isArray(v) ? v[0] : v;
    if (typeof s === 'string' && s.trim()) out[k] = s.trim().slice(0, 80);
  }
  return out;
}

const EMPTY_LIST: WheelList = { total: 0, page: 1, limit: 24, wheels: [], facets: null };

/** Server-side list (ISR-cached). */
export async function fetchWheels(q: WheelQuery, limit = 24): Promise<WheelList> {
  try {
    const res = await fetch(`${API_BASE}/api/wheels?${toQueryString(q, { limit: String(limit) })}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return EMPTY_LIST;
    return (await res.json()) as WheelList;
  } catch {
    return EMPTY_LIST;
  }
}

export async function fetchWheelHome(limit = 8): Promise<{ total: number; wheels: WheelCardData[] }> {
  try {
    const res = await fetch(`${API_BASE}/api/wheels/home?limit=${limit}`, { next: { revalidate: 900 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return { total: 0, wheels: [] };
    return await res.json();
  } catch {
    return { total: 0, wheels: [] };
  }
}

export async function fetchWheel(slug: string): Promise<{ wheel: WheelDetail; variants: WheelCardData[]; similar: WheelCardData[] } | null> {
  try {
    const res = await fetch(`${API_BASE}/api/wheels/slug/${encodeURIComponent(slug)}`, { next: { revalidate: 600 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchWheelSlugs(): Promise<{ slug: string; updatedAt?: string }[]> {
  try {
    const res = await fetch(`${API_BASE}/api/wheels/slugs`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

const n1 = (n: number) => (Number.isInteger(n) ? String(n) : n.toLocaleString('de-DE', { maximumFractionDigits: 1 }));

export const TYPE_LABEL: Record<WheelType, string> = { alu: 'Alufelge', stahl: 'Stahlfelge', komplettrad: 'Komplettrad' };
export const wheelSizeLabel = (w: Pick<WheelCardData, 'width' | 'diameter'>) => `${n1(w.width)}x${n1(w.diameter)}`;
export const wheelPath = (w: Pick<WheelCardData, 'slug'>) => `/felgen/${w.slug}`;
export const wheelTitle = (w: Pick<WheelCardData, 'brand' | 'design' | 'name'>) =>
  [w.brand, w.design].filter(Boolean).join(' ') || w.name;
export const mm = (n?: number) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : '');
