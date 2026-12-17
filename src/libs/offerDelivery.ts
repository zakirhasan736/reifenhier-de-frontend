/**
 * Delivery time text for an offer. Some feeds leave `delivery_time` empty
 * (Reifentiefpreis DE sends none at all), which rendered "Lieferung:" with
 * nothing after it on the cheapest — most clicked — offer.
 *
 * Vendor defaults below are what the shop states on its own product page;
 * re-check them if a shop changes its shipping promise.
 */
const VENDOR_DEFAULTS: { match: RegExp; text: string }[] = [
  // reifentiefpreis.de product page: "Lieferbar — Lieferzeit 2–5 Werktage" (checked 17.12.2026)
  { match: /reifentiefpreis/i, text: '2–5 Werktage' },
];

type OfferLike = { vendor?: string; delivery_time?: string | number | null };

export function offerDeliveryText(offer?: OfferLike | null): string {
  const raw = String(offer?.delivery_time ?? '').trim();
  if (raw && raw !== '0') {
    return raw
      .replace(/sofort versandfertig,\s*Lieferfrist\s*/i, 'sofort versandfertig · ')
      .replace(/(\d)\s*-\s*(\d)/g, '$1–$2');
  }
  const vendor = String(offer?.vendor || '');
  return VENDOR_DEFAULTS.find(d => d.match.test(vendor))?.text || '';
}
