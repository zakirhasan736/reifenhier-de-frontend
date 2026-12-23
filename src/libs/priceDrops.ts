/** Tyres whose best price fell in the last 30 days (API: /api/products/price-drops). */
const API = (process.env.NEXT_PUBLIC_API_URL || 'https://api.reifexa.de').replace(/\/$/, '')

export type PriceDrop = {
  slug: string
  product_name: string
  brand_name?: string
  size: string
  before: number
  now: number
  percent: number
  vendor: string
  shipping?: string | number | null
  product_image?: string | string[]
  awin_image_url?: string
  merchant_thumb_url?: string
  merchant_image_url?: string
}
export type PriceDrops = { category: string; checked_at: string; drops: PriceDrop[] }

export async function fetchPriceDrops(category?: string, limit = 3): Promise<PriceDrops | null> {
  try {
    const q = new URLSearchParams({ limit: String(limit), ...(category ? { kategorie: category } : {}) })
    const res = await fetch(`${API}/api/products/price-drops?${q}`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    const data = (await res.json()) as PriceDrops
    const drops = (data?.drops || []).filter(d => d?.slug && d.now > 0 && d.before > d.now)
    return drops.length ? { ...data, drops } : null
  } catch {
    return null
  }
}

/** "Triangle 205/55 R16 94V TW401 XL" → "Triangle TW401": brand and model, the size has its own line. */
export function modelName(d: Pick<PriceDrop, 'product_name' | 'brand_name'>): string {
  const text = String(d.product_name || '')
    .replace(/\d{3}\s*\/\s*\d{2}\s*Z?R\s*\d{2}C?/gi, ' ')
    .replace(/\b\d{2,3}(?:\/\d{2,3})?[A-Z]\b/g, ' ')
    .replace(/\b(?:XL|FSL|FR|MFS|3PMSF|M\+S|RFT|BSW)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const brand = String(d.brand_name || '').trim()
  return brand && !text.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${text}` : text
}
