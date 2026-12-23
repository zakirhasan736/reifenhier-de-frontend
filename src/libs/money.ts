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

/** Shipping cost of an offer; null = the shop's feed does not say (never "free"). */
export function shippingCost(value: unknown): number | null {
  if (typeof value === 'string' && /kostenlos|gratis|free|frei/i.test(value)) return 0;
  const n = toMoneyNumber(value);
  return n != null && n >= 0 ? n : null;
}

/** "+ 5,90 € Versand" / "Versand kostenlos" / "zzgl. Versand laut Shop" */
export function shippingLabel(value: unknown): string {
  const n = shippingCost(value);
  if (n == null) return 'zzgl. Versand laut Shop';
  return n === 0 ? 'Versand kostenlos' : `+ ${formatEuro(n)} Versand`;
}

export const SPOT_LABEL: Record<string, string> = {
  best_price: 'Bester Preis',
  best_total: 'Bester Gesamtpreis',
  second_price: 'Zweitgünstigster Preis',
  option: 'Weitere gute Option',
};
