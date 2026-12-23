import VendorExitLink from '@/components/elements/VendorExitLink';
import { formatEuro, shippingLabel, shopLabel, SPOT_LABEL, toMoneyNumber } from '@/libs/money';

export type CardOffer = {
  vendor: string;
  vendor_id?: string;
  price: number | string;
  in_stock?: boolean;
  delivery_cost?: string | number | null;
  delivery_time?: string | number | null;
  /** True reason for the label, set by the API (see SPOT_LABEL) */
  spot?: string;
  /** A fourth shop with its own reason, e.g. the fastest */
  extra?: boolean;
};
type Exit<T> = (offer: T, instruction: string) => { href: string; onExit: () => void };

const PLACE = ['best_price', 'second_price', 'third_price'];
const days = (o: CardOffer) =>
  /\d+(?:\s*[-–]\s*\d+)?\s*(?:Werk)?tage?/i.exec(String(o.delivery_time ?? ''))?.[0].replace(/\s*[-–]\s*/, '–') ?? '';

/** The three cheapest shops in price order (shops that deliver first) and the extra shop. */
export function splitOffers<T extends CardOffer>(offers?: T[] | null): { shown: T[]; extra?: T } {
  const list = Array.isArray(offers) ? offers : [];
  const shown = list
    .filter(o => !o.extra)
    .sort((a, b) => Number(a.in_stock === false) - Number(b.in_stock === false) || (toMoneyNumber(a.price) ?? 0) - (toMoneyNumber(b.price) ?? 0))
    .slice(0, 3);
  return { shown, extra: list.find(o => o.extra) };
}

/**
 * Shop block of the tyre and wheel cards: the three cheapest shops in one row
 * (three columns, on phones too) and below it one more shop with its own true
 * reason: fastest, best total price or close to the best price.
 */
export default function CardOffers<T extends CardOffer>({ offers, exit }: { offers?: T[] | null; exit: Exit<T> }) {
  const { shown, extra } = splitOffers(offers);
  const extraLabel = extra ? SPOT_LABEL[extra.spot || ''] : '';
  return (
    <>
      {shown.length > 0 && (
        <ul className="competitor-product-lists mt-2.5 grid grid-cols-3 gap-1.5 max-sm:mt-2">
          {shown.map((item, i) => (
            <li key={item.vendor_id || item.vendor} className="min-w-0">
              <VendorExitLink
                {...exit(item, 'Direkt zum Angebot')}
                className={`flex h-full w-full flex-col items-center rounded-[10px] border px-0.5 py-1.5 text-center font-secondary transition-colors hover:border-primary-100 ${
                  i === 0 ? 'border-[#1F7A3A] bg-[#F1F9F3]' : 'border-[#E4E7EE] bg-mono-0'
                }`}
              >
                <span className={`flex h-[24px] items-center text-[10px] font-semibold leading-[12px] ${item.spot && !PLACE.slice(1).includes(item.spot) ? 'text-[#1F7A3A]' : 'text-[#5A5B61]'}`}>
                  {item.in_stock === false ? 'Nicht lieferbar' : SPOT_LABEL[item.spot || PLACE[i]]}
                </span>
                <span className="flex min-h-[28px] max-w-full items-center text-[11px] font-medium leading-[14px] text-[#404042]" style={{ hyphens: 'manual' }}>
                  {shopLabel(item.vendor)}
                </span>
                <span className={`mt-1 whitespace-nowrap text-[14px] font-bold leading-[1.2] tabular-nums tracking-[-0.02em] ${i === 0 ? 'text-[#1F7A3A]' : 'text-[#16171A]'}`}>
                  {formatEuro(item.price)}
                </span>
                <span className="mt-1 text-[10px] leading-[12px] text-[#5A5B61]">{shippingLabel(item.delivery_cost)}</span>
              </VendorExitLink>
            </li>
          ))}
        </ul>
      )}
      {extra && extraLabel ? (
        <VendorExitLink
          {...exit(extra, 'Direkt zum Angebot')}
          className="mt-1.5 block w-full rounded-[10px] bg-[#F2F5FF] px-2.5 py-1.5 font-secondary transition-colors hover:bg-[#E6ECFF]"
        >
          <span className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 text-left text-[11px] font-semibold leading-[15px] text-[#2F4FD8]">
              {extra.spot === 'fastest' && days(extra) ? `Schnellste: ${days(extra)}` : extraLabel}
            </span>
            <span className="shrink-0 text-[13px] font-bold leading-[15px] tabular-nums text-[#16171A]">{formatEuro(extra.price)}</span>
          </span>
          <span className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 text-[11px] leading-[14px]">
            <span className="font-medium text-[#16171A]">{extra.vendor}</span>
            <span className="text-[10px] text-[#5A5B61]">{shippingLabel(extra.delivery_cost)}</span>
          </span>
        </VendorExitLink>
      ) : null}
    </>
  );
}
