import { brandPath, brandSlug } from '@/libs/seo/landing';
import { fetchLandings } from '@/libs/seo/landingData';
import type { Product } from '@/types/product';
import { cardList } from '@/libs/cardProps';
import { stripInternalLinks } from '@/libs/seo/stripInternalLinks';

const API = (
  process.env.NEXT_PUBLIC_API_URL || 'https://api.reifexa.de'
).replace(/\/$/, '');

export type FeaturedHomeData = {
  title: string;
  category: string;
  products: Product[];
};

export type BrandHomeItem = {
  brand_name: string;
  brandLogo: string;
  count: number;
  /** Brand page; missing when the brand has none */
  href?: string;
};

async function fetchJson<T>(path: string, revalidate = 300): Promise<T | null> {
  try {
    const res = await fetch(`${API}/api/products/${path}`, {
      next: { revalidate },
    });
    if (!res.ok) return null;
    return stripInternalLinks((await res.json()) as T);
  } catch {
    return null;
  }
}

export async function getFeaturedHomeData(): Promise<FeaturedHomeData> {
  const data = await fetchJson<FeaturedHomeData>('sessions-products', 60);
  return {
    title: data?.title || 'Our recommendation',
    category: data?.category || 'Winterreifen',
    products: Array.isArray(data?.products) ? data.products : [],
  };
}

/** Cheapest tyre per common size for the season chosen in /ops; null = section stays hidden. */
export async function getCheapestHomeTyres(): Promise<{ category: string; products: Product[] } | null> {
  const data = await fetchJson<{ category?: string; products?: Product[] }>('cheapest-tyres?limit=12');
  if (!data?.category || !data.products?.length) return null;
  return { category: data.category, products: cardList(data.products as unknown as Record<string, unknown>[]) as unknown as Product[] };
}

export async function getLatestHomeProducts(): Promise<Product[]> {
  const data = await fetchJson<{ products?: Product[] }>('latest-products');
  return Array.isArray(data?.products) ? data.products : [];
}

export async function getHomeBrands(): Promise<BrandHomeItem[]> {
  const [data, landings] = await Promise.all([
    fetchJson<{ brands?: BrandHomeItem[] }>('brand-summary'),
    fetchLandings().catch(() => null),
  ]);
  // Link to the indexable brand page; the filter list (?brand=) is blocked in robots.txt.
  const pages = new Set((landings?.brands ?? []).map(b => brandSlug(b.name)));
  return (Array.isArray(data?.brands) ? data.brands : []).map(b => ({
    ...b,
    href: pages.has(brandSlug(b.brand_name || '')) ? brandPath(b.brand_name) : undefined,
  }));
}
