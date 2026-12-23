/** Parse API money values that may be number or DE-formatted string ("163,77"). */
export function toMoneyNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const s = value.trim();
    if (!s) return null;
    const normalized = s
      .replace(/\s/g, '')
      .replace(/\.(?=\d{3}(\D|$))/g, '')
      .replace(',', '.')
      .replace(/[^\d.-]/g, '');
    if (!normalized || normalized === '-' || normalized === '.') return null;
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Format for German UI, e.g. "163,77 €". */
export function formatEuro(
  value: unknown,
  opts?: { suffix?: boolean; fallback?: string }
): string {
  const n = toMoneyNumber(value);
  if (n == null) return opts?.fallback ?? '';
  const formatted = n.toFixed(2).replace('.', ',');
  return opts?.suffix === false ? formatted : `${formatted} €`;
}

/** "Kostenlose Lieferung (ab 2 Reifen)" → 2; the 2 is a quantity, not a price. */
function freeFrom(value: unknown): number {
  const m = typeof value === 'string' ? /\bab\s*(\d+)\s*(?:Reifen|Stück|Stk)/i.exec(value) : null;
  return m ? Number(m[1]) : 0;
}

/** Shipping cost of an offer; null = the shop's feed does not say (never "free"). */
export function shippingCost(value: unknown): number | null {
  if (freeFrom(value)) return null; // depends on the quantity: no fixed cost
  if (typeof value === 'string' && /kostenlos|gratis|free|frei/i.test(value)) return 0;
  const n = toMoneyNumber(value);
  return n != null && n >= 0 ? n : null;
}

/** "+ 5,90 € Versand" / "Versand kostenlos" / "zzgl. Versand laut Shop" */
export function shippingLabel(value: unknown): string {
  const from = freeFrom(value);
  if (from) return `Ab ${from} Reifen versandfrei`;
  const n = shippingCost(value);
  if (n == null) return 'zzgl. Versand laut Shop';
  return n === 0 ? 'Versand kostenlos' : `+ ${formatEuro(n)} Versand`;
}

export const SPOT_LABEL: Record<string, string> = {
  best_price: 'Bester Preis',
  best_total: 'Bester Gesamtpreis',
  second_price: 'Zweitbester Preis',
  third_price: 'Drittbester Preis',
  option: 'Weitere gute Option',
  fastest: 'Schnellste Lieferung',
};

/** Shop names as people know them; the soft hyphen lets long names break in narrow columns. */
export function shopLabel(vendor: unknown): string {
  const v = String(vendor || '').trim();
  if (/^reifen DE$/i.test(v)) return 'reifen.de';
  return v
    .replace(/ (?:DE|EU)$/, '')
    .replace(/^Reifentiefpreis/, 'Reifen\u00ADtiefpreis')
    .replace(/^ReifenDirekt/, 'Reifen\u00ADDirekt');
}

/** For sorting by price + shipping. Free from n tyres sorts as free (sets are the usual order); unknown = null. */
export function shippingForSort(value: unknown): number | null {
  return freeFrom(value) ? 0 : shippingCost(value);
}

type PricedOffer = { price: unknown; delivery_cost?: unknown; in_stock?: boolean };

/**
 * The offer that is cheapest incl. shipping although another shop has the lower
 * price. null when it is the same shop or any shop in stock has no fixed shipping
 * cost (same rule as spot "best_total" in the API).
 */
export function bestTotalOffer<T extends PricedOffer>(offers: T[] = []): T | null {
  const list = offers
    .filter(o => o.in_stock !== false && (toMoneyNumber(o.price) ?? 0) > 0)
    .map(offer => ({ offer, price: toMoneyNumber(offer.price) as number, shipping: shippingCost(offer.delivery_cost) }));
  if (list.length < 2 || list.some(o => o.shipping == null)) return null;
  const total = (o: (typeof list)[number]) => o.price + (o.shipping as number);
  const cheapest = list.reduce((a, b) => (b.price < a.price ? b : a));
  const best = list.reduce((a, b) => (total(b) < total(a) - 0.004 ? b : a), cheapest);
  return best === cheapest ? null : best.offer;
}
