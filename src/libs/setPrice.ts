import { formatEuro, shippingCost, shippingLabel, toMoneyNumber } from '@/libs/money';

/**
 * Price of 1, 2 or 4 tyres (or wheels) with shipping. The feeds state the shipping cost of
 * ONE piece. What a shop charges for more pieces is only calculated when it is certain:
 *  - free for one piece → free for all
 *  - "Kostenlose Lieferung (ab 2 Reifen)" in the feed
 *  - the shop's own shipping page (FREE_FROM below)
 * Everything else is unknown (null): the site then shows no total, never a guess.
 * All rules are for the German mainland (islands cost extra at most shops).
 */
export type Quantity = 1 | 2 | 4;
export const QUANTITIES: Quantity[] = [1, 2, 4];

const FREE_FROM: { match: RegExp; from: number }[] = [
  // goodwheel.de, "Versand & Lieferung": tyres and wheels 1 piece 5,95 €, from 2 free (checked 24.12.2026)
  { match: /^goodwheel\b/i, from: 2 },
  // reifen24.de, "Ihre Vorteile": free from the second tyre and the second wheel (checked 24.12.2026)
  { match: /^reifen ?24\b/i, from: 2 },
];

type Offer = { vendor?: string; price: unknown; delivery_cost?: unknown; in_stock?: boolean };

/** Shipping for the whole order in euros; null = the shop does not state it for this quantity. */
export function shippingFor(offer: Offer, qty: Quantity): number | null {
  const one = shippingCost(offer.delivery_cost);
  if (qty === 1 || one === 0) return one;
  const text = /\bab\s*(\d+)\s*(?:Reifen|Stück|Stk)/i.exec(String(offer.delivery_cost ?? ''));
  const from = text ? Number(text[1]) : FREE_FROM.find(r => r.match.test(String(offer.vendor || '').trim()))?.from;
  return from && qty >= from ? 0 : null;
}

/** Price of the goods without shipping. */
export const goodsPrice = (offer: Offer, qty: Quantity) => Math.round((toMoneyNumber(offer.price) ?? 0) * qty * 100) / 100;

/** Goods + shipping; null when the shipping cost is unknown. */
export function setTotal(offer: Offer, qty: Quantity): number | null {
  const ship = shippingFor(offer, qty);
  const goods = goodsPrice(offer, qty);
  return ship == null || !(goods > 0) ? null : Math.round((goods + ship) * 100) / 100;
}

export function setShippingLabel(offer: Offer, qty: Quantity): string {
  if (qty === 1) return shippingLabel(offer.delivery_cost);
  const ship = shippingFor(offer, qty);
  return ship == null ? 'zzgl. Versand laut Shop' : ship === 0 ? 'Versand kostenlos' : `+ ${formatEuro(ship)} Versand`;
}

/** Shop with the lowest known total among those that deliver; null when no total is known. */
export function bestSet<T extends Offer>(offers: T[] | null | undefined, qty: Quantity): { offer: T; total: number } | null {
  let best: { offer: T; total: number } | null = null;
  for (const offer of offers || []) {
    const total = offer.in_stock === false ? null : setTotal(offer, qty);
    if (total != null && (!best || total < best.total - 0.004)) best = { offer, total };
  }
  return best;
}
