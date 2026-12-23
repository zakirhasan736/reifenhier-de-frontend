import { ArrowRight } from 'lucide-react';
import VendorExitLink from '@/components/elements/VendorExitLink';
import { OfferVendorLogo } from '@/components/offers/offerShared';
import { formatEuro, shippingLabel, SPOT_LABEL, toMoneyNumber } from '@/libs/money';
import { offerDeliveryText } from '@/libs/offerDelivery';

/** Reference to an offer worth a second look, picked by the API (turns hourly). */
export type HighlightRef = { vendor: string; vendor_id?: string; price?: number; spot: string };

type Offer = {
  vendor: string;
  vendor_id?: string;
  vendor_logo?: string;
  price: number | string;
  in_stock?: boolean;
  delivery_cost?: string | number | null;
  delivery_time?: string | number | null;
};

const same = (o: { vendor: string; vendor_id?: string }, r: HighlightRef) => (r.vendor_id ? o.vendor_id === r.vendor_id : o.vendor === r.vendor);

/** Label of an offer in the full list, e.g. "Weitere gute Option". */
export function highlightLabel(offer: Offer, refs?: HighlightRef[] | null): string {
  const r = refs?.find(x => same(offer, x));
  return r ? SPOT_LABEL[r.spot] || '' : '';
}

/** Up to two other shops next to the best price, each with its true reason. */
export default function HighlightOffers<T extends Offer>({ offers, refs, exit }: { offers: T[]; refs?: HighlightRef[] | null; exit: (o: T) => { href: string; onExit: () => void } }) {
  const list = (refs ?? [])
    .map(r => ({ ref: r, offer: offers.find(o => same(o, r) && o.in_stock !== false && (toMoneyNumber(o.price) ?? 0) > 0) }))
    .filter((x): x is { ref: HighlightRef; offer: T } => Boolean(x.offer && SPOT_LABEL[x.ref.spot]))
    .slice(0, 2);
  if (!list.length) return null;
  return (
    <div className="mt-3" data-highlight-offers>
      <p className="mb-1.5 !text-[13px] font-semibold !leading-[1.4] !text-[#16171A]">Auch interessant</p>
      <ul className={`grid gap-2 ${list.length > 1 ? 'sm:grid-cols-2' : ''}`}>
        {list.map(({ ref, offer }) => {
          const delivery = offerDeliveryText(offer).replace(/^sofort versandfertig · /, '');
          return (
            <li key={offer.vendor_id || offer.vendor} className="min-w-0">
              <VendorExitLink {...exit(offer)} className="block h-full w-full rounded-[12px] border border-[#D5DEFB] bg-[#F5F8FF] px-3 py-2.5 font-secondary transition-colors hover:border-primary-100">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold leading-[16px] text-[#1F7A3A]">{SPOT_LABEL[ref.spot]}</span>
                  <ArrowRight size={15} className="shrink-0 text-primary-100" />
                </span>
                <span className="mt-1 flex items-center justify-between gap-2">
                  <OfferVendorLogo vendor={offer.vendor} vendorLogo={offer.vendor_logo} className="h-[22px] w-auto max-w-[96px] object-contain object-left" />
                  <span className="shrink-0 text-[17px] font-bold leading-[22px] tabular-nums text-[#16171A]">{formatEuro(offer.price)}</span>
                </span>
                <span className="mt-1 block text-[12px] leading-[16px] text-[#5A5B61]">
                  {offer.vendor} · {shippingLabel(offer.delivery_cost)}
                  {delivery ? <span className="block">Lieferung: {delivery}</span> : null}
                </span>
              </VendorExitLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
