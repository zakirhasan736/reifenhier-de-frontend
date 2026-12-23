/**
 * Only what a product card renders goes into the page.
 *
 * Product cards are client components, so Next embeds every prop passed to
 * them in the HTML (RSC payload). Listing pages passed whole product records:
 * per offer the raw merchant link, the raw AWIN URL, all payment icons,
 * product names … — about a third of the HTML of the homepage and size/brand
 * pages (homepage 982 KB, 20 KB of text). Cards use 3 offers and 7 offer
 * fields; the count of all offers is kept in total_offers.
 *
 * Side effect, wanted: raw affiliate/merchant URLs no longer appear in the
 * page source (clicks go through /to → backend, which logs them for AWIN).
 */
const CARD_FIELDS = [
  '_id', 'slug', 'brand_logo', 'product_image', 'awin_image_url', 'merchant_thumb_url', 'merchant_image_url',
  'merchant_product_third_category', 'brand_name', 'search_price', 'average_rating', 'rating_count',
  'cheapest_offer', 'expensive_offer', 'savings_percent', 'savings_amount', 'product_name', 'dimensions',
  'fuel_class', 'wet_grip', 'noise_class', 'in_stock', 'total_offers', 'width', 'height', 'diameter',
  'lastIndex', 'speedIndex', 'ean', 'tyre_label_info', 'price_trend',
] as const;
const OFFER_FIELDS = ['vendor', 'vendor_id', 'price', 'affiliate_product_cloak_url', 'in_stock', 'delivery_cost', 'delivery_time', 'spot', 'extra'] as const;

const num = (v: unknown) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : Infinity;
};

export function cardProps<T extends Record<string, unknown>>(p: T): T {
  if (!p || typeof p !== 'object') return p;
  const out: Record<string, unknown> = {};
  for (const k of CARD_FIELDS) if (p[k] !== undefined && p[k] !== null) out[k] = p[k];
  const offers = Array.isArray(p.offers) ? (p.offers as Record<string, unknown>[]) : [];
  if (offers.length) {
    // The three cheapest shops in price order, then the API's extra shops (fastest, best total …).
    const extras = offers.filter(o => o?.extra).slice(0, 2);
    out.offers = offers
      .filter(o => !o?.extra)
      .sort((a, b) => Number(a?.in_stock === false) - Number(b?.in_stock === false) || num(a?.price) - num(b?.price))
      .slice(0, 3)
      .concat(extras)
      .map(o => {
        const slim: Record<string, unknown> = {};
        for (const k of OFFER_FIELDS) if (o?.[k] !== undefined && o?.[k] !== null) slim[k] = o[k];
        return slim;
      });
    // delivery time is only read next to "Schnellste Lieferung"
    for (const o of out.offers as Record<string, unknown>[]) if (o.spot !== 'fastest') delete o.delivery_time;
    out.total_offers = Math.max(Number(p.total_offers) || 0, offers.length);
  }
  // the price sparkline needs ~30 points, not the full history
  const pts = (p.price_trend as { points?: unknown[] } | undefined)?.points;
  if (Array.isArray(pts) && pts.length > 31) out.price_trend = { points: pts.slice(-31) };
  return out as T;
}

export const cardList = <T extends Record<string, unknown>>(list: T[] | undefined | null): T[] =>
  Array.isArray(list) ? list.map(cardProps) : [];
