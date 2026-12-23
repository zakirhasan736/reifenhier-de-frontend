import VendorExitLink from '@/components/elements/VendorExitLink';
import { formatEuro, shopLabel, SPOT_LABEL, toMoneyNumber } from '@/libs/money';
import { goodsPrice, setShippingLabel, setTotal, type Quantity } from '@/libs/setPrice';
import { useQuantity } from '@/libs/useQuantity';

export type CardOffer = {
  vendor: string;
  vendor_id?: string;
  price: number | string;
  in_stock?: boolean;
  delivery_cost?: string | number | null;
  delivery_time?: string | number | null;
  /** True reason for the label, set by the API (see SPOT_LABEL) */
  spot?: string;
  /** One more shop with its own reason, e.g. the fastest */
  extra?: boolean;
};
type Exit<T> = (offer: T, instruction: string) => { href: string; onExit: () => void };

const PLACE = ['best_price', 'second_price', 'third_price'];
/** For 2 or 4 pieces the shipping changes, so "best total" of one piece no longer holds: name the place. */
const spotFor = (o: CardOffer, qty: Quantity, i?: number) =>
  (qty > 1 && o.spot === 'best_total' ? undefined : o.spot) || (i === undefined ? 'option' : PLACE[i]);
/** Total with shipping, or the price of the goods when the shop does not state its shipping. */
const priceFor = (o: CardOffer, qty: Quantity) => (qty === 1 ? o.price : setTotal(o, qty) ?? goodsPrice(o, qty));
const days = (o: CardOffer) =>
  /\d+(?:\s*[-–]\s*\d+)?\s*(?:Werk)?tage?/i.exec(String(o.delivery_time ?? ''))?.[0].replace(/\s*[-–]\s*/, '–') ?? '';

/** The three cheapest shops in price order (shops that deliver first) and up to two extra shops. */
export function splitOffers<T extends CardOffer>(offers?: T[] | null): { shown: T[]; extras: T[] } {
  const list = Array.isArray(offers) ? offers : [];
  const shown = list
    .filter(o => !o.extra)
    .sort((a, b) => Number(a.in_stock === false) - Number(b.in_stock === false) || (toMoneyNumber(a.price) ?? 0) - (toMoneyNumber(b.price) ?? 0))
    .slice(0, 3);
  return { shown, extras: list.filter(o => o.extra).slice(0, 2) };
}

/** Rows of the list: the extra shops first; free places go to the shown shops with a label of their own. */
export function listOffers<T extends CardOffer>(offers?: T[] | null): T[] {
  const { shown, extras } = splitOffers(offers);
  const rest = shown.slice(1).filter(o => o.in_stock !== false && o.spot);
  const special = (o: T) => Number(PLACE.includes(o.spot || ''));
  return [...extras, ...rest.sort((a, b) => special(a) - special(b))]
    .slice(0, 2)
    .sort((a, b) => (toMoneyNumber(a.price) ?? 0) - (toMoneyNumber(b.price) ?? 0));
}

/** The three cheapest shops in one row (three columns, on phones too). */
export default function CardOffers<T extends CardOffer>({ offers, exit }: { offers?: T[] | null; exit: Exit<T> }) {
  const { shown } = splitOffers(offers);
  const qty = useQuantity();
  if (!shown.length) return null;
  return (
    <ul className="competitor-product-lists mt-2.5 grid grid-cols-3 gap-1.5 max-sm:mt-2">
      {shown.map((item, i) => (
        <li key={item.vendor_id || item.vendor} className="min-w-0">
          <VendorExitLink
            {...exit(item, 'Direkt zum Angebot')}
            className={`flex h-full w-full flex-col items-center rounded-[10px] border px-0.5 py-1.5 text-center font-secondary transition-colors hover:border-primary-100 ${
              i === 0 ? 'border-[#1F7A3A] bg-[#F1F9F3]' : 'border-[#E4E7EE] bg-mono-0'
            }`}
          >
            <span className={`flex h-[24px] items-center text-[10px] font-semibold leading-[12px] ${!PLACE.slice(1).includes(spotFor(item, qty, i)) ? 'text-[#1F7A3A]' : 'text-[#5A5B61]'}`}>
              {item.in_stock === false ? 'Nicht lieferbar' : SPOT_LABEL[spotFor(item, qty, i)]}
            </span>
            <span className="flex min-h-[28px] max-w-full items-center text-[11px] font-medium leading-[14px] text-[#404042]" style={{ hyphens: 'manual' }}>
              {shopLabel(item.vendor)}
            </span>
            <span className={`mt-1 whitespace-nowrap text-[14px] font-bold leading-[1.2] tabular-nums tracking-[-0.02em] ${i === 0 ? 'text-[#1F7A3A]' : 'text-[#16171A]'}`}>
              {formatEuro(priceFor(item, qty))}
            </span>
            <span className="mt-1 text-[10px] leading-[12px] text-[#5A5B61]">{setShippingLabel(item, qty)}</span>
          </VendorExitLink>
        </li>
      ))}
    </ul>
  );
}

/** List below the buttons: two more shops with full name, their true reason, price and shipping. */
export function CardShopList<T extends CardOffer>({ offers, exit }: { offers?: T[] | null; exit: Exit<T> }) {
  const rows = listOffers(offers);
  const qty = useQuantity();
  if (!rows.length) return null;
  return (
    <ul aria-label="Weitere Shops" className="mt-2.5 divide-y divide-[#EEF0F4] border-t border-[#EEF0F4] font-secondary">
      {rows.map(o => (
        <li key={o.vendor_id || o.vendor} className="last:[&>a]:pb-0">
          <VendorExitLink
            {...exit(o, 'Direkt zum Angebot')}
            className="flex w-full items-start justify-between gap-2 py-2 transition-colors hover:bg-[#F5F7FB]"
          >
            <span className="min-w-0 text-left">
              <span className="block text-[13px] font-medium leading-[17px] text-[#16171A] [overflow-wrap:anywhere]">{o.vendor}</span>
              <span className="block text-[11px] font-semibold leading-[15px] text-[#1F7A3A]">
                {SPOT_LABEL[spotFor(o, qty)]}
                {o.spot === 'fastest' && days(o) ? <span className="block font-medium text-[#404042]">{days(o)}</span> : null}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-[14px] font-bold leading-[17px] tabular-nums text-[#16171A]">{formatEuro(priceFor(o, qty))}</span>
              <span className="block text-[11px] leading-[15px] text-[#5A5B61]">{setShippingLabel(o, qty)}</span>
            </span>
          </VendorExitLink>
        </li>
      ))}
    </ul>
  );
}
