'use client';

import Link from 'next/link';
import { Eye } from 'lucide-react';
import CardOffers, { CardShopList, splitOffers } from '@/components/elements/cards/CardOffers';
import WheelImage from '@/components/wheels/WheelImage';
import { bestSet, goodsPrice, setShippingLabel } from '@/libs/setPrice';
import { useQuantity } from '@/libs/useQuantity';
import PriceSparkline from '@/components/elements/PriceSparkline';
import SavingsPercentBadge from '@/components/elements/SavingsPercentBadge';
import { formatSavingsPercent } from '@/libs/savings';
import VendorExitLink from '@/components/elements/VendorExitLink';
import { buildVendorExitUrl, onVendorExitClick } from '@/libs/analytics/vendorExit';
import { useVisitorUuid } from '@/utils/uuidContext';
import { formatEuro } from '@/libs/money';
import { TYPE_LABEL, mm, wheelPath, wheelSizeLabel, wheelTitle, type WheelCardData, type WheelOffer } from '@/libs/wheels';

/**
 * Wheel card — same visual language as the tyre ProductCard (image stage,
 * brand row, title, spec chips, price, labelled shops, both buttons) and
 * the same compact phone layout (image left, facts right).
 */
export default function WheelCard({ wheel, from = 'wheel-card', onPreview }: { wheel: WheelCardData; from?: string; onPreview?: (w: WheelCardData) => void }) {
  const uuid = useVisitorUuid();
  const href = wheelPath(wheel);
  const title = wheelTitle(wheel);
  // same rule and badge as the tyre cards
  const savingsLabel = wheel.offerCount > 1 ? formatSavingsPercent(wheel.minPrice, wheel.maxPrice) : null;
  const specs = [
    { k: 'Größe', v: `${wheelSizeLabel(wheel)}″` },
    wheel.et !== undefined ? { k: 'ET', v: mm(wheel.et) } : null,
    wheel.pcdLabel ? { k: 'LK', v: wheel.pcdLabel } : null,
    wheel.centerBore ? { k: 'ML', v: mm(wheel.centerBore) } : null,
  ].filter(Boolean) as { k: string; v: string }[];

  const cheapest = splitOffers(wheel.offers).shown[0];
  // 2 or 4 pieces: the shop with the lowest total incl. shipping
  const qty = useQuantity();
  const set = qty > 1 ? bestSet(wheel.offers, qty) : null;
  const best = set?.offer ?? cheapest;
  const setPrice = qty > 1 && best ? set?.total ?? goodsPrice(best, qty) : null;
  const exit = (o: WheelOffer, instruction: string) => ({
    href: buildVendorExitUrl({
      token: o.affiliate_product_cloak_url || '',
      productId: wheel._id,
      uuid,
      from,
      vendor: o.vendor,
      vendorId: o.vendor_id,
      brand: wheel.brand,
      instruction,
    }),
    onExit: () =>
      onVendorExitClick({
        productId: wheel._id,
        productName: wheel.name,
        brandName: wheel.brand,
        vendor: o.vendor,
        vendorId: o.vendor_id,
        source: from,
        instruction,
        vendorPrice: o.price,
      }),
  });

  return (
    <div className="product-card-item flex h-full w-full flex-col overflow-hidden rounded-[16px] border border-[#EEF0F4] bg-mono-0 transition-shadow hover:shadow-[0_12px_30px_-16px_rgba(22,23,26,0.35)]">
      <div className="flex flex-col max-sm:flex-row max-sm:items-start max-sm:gap-3 max-sm:px-3 max-sm:pt-3">
        <div className="relative p-2.5 max-sm:w-[104px] max-sm:shrink-0 max-sm:p-0">
          <Link
            href={href}
            className="relative flex h-[148px] w-full items-center justify-center overflow-hidden rounded-[12px] bg-[radial-gradient(circle_at_50%_45%,#FFFFFF_0%,#EEF1F6_75%)] max-sm:h-[112px]"
            aria-label={title}
          >
            <WheelImage
              sources={[wheel.image, ...(wheel.images || [])]}
              alt={`${title} ${wheelSizeLabel(wheel)} ${wheel.color || ''}`.trim()}
              className="h-[132px] w-auto max-w-full object-contain mix-blend-multiply max-sm:h-[92px] max-sm:max-w-[96px]"
            />
          </Link>
          <span className="absolute left-4 top-4 rounded-full bg-mono-0/95 px-2 py-0.5 text-[11px] font-semibold text-[#3A4050] shadow-sm max-sm:left-1 max-sm:top-1 max-sm:text-[10px]">
            {TYPE_LABEL[wheel.type] || 'Felge'}
          </span>
          {onPreview ? (
            <button
              type="button"
              onClick={() => onPreview(wheel)}
              className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-[#16171A]/85 px-2 py-1 text-[11px] font-semibold !text-mono-0 [&_*]:!text-mono-0 shadow-sm hover:bg-[#16171A] max-sm:right-1 max-sm:top-auto max-sm:bottom-1 max-sm:px-1.5"
              aria-label={`${title} am Auto ansehen`}
            >
              <Eye size={12} /> <span className="max-sm:hidden">Am Auto ansehen</span>
            </button>
          ) : null}
          {savingsLabel ? (
            <span className="absolute bottom-4 right-4 max-sm:hidden">
              <SavingsPercentBadge label={savingsLabel} tooltipPlacement="left" />
            </span>
          ) : null}
        </div>

        <div className="px-4 pt-2 max-sm:min-w-0 max-sm:flex-1 max-sm:p-0">
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className="truncate text-[13px] font-semibold uppercase tracking-wide text-[#404042]">{wheel.brand}</p>
            <span
              className={`inline-flex shrink-0 items-center gap-1 text-[12px] font-medium max-sm:text-[11px] ${
                wheel.inStock === false ? 'text-[#B42318]' : 'text-[#067647]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${wheel.inStock === false ? 'bg-[#B42318]' : 'bg-[#12B76A]'}`} />
              {wheel.inStock === false ? 'Nicht lieferbar' : 'Lieferbar'}
            </span>
          </div>
          <Link href={href}>
            <h3 className="line-clamp-2 min-h-[38px] text-[15px] font-semibold leading-[1.3] text-[#16171A] max-sm:min-h-0 max-sm:text-[14px]">
              {title}
            </h3>
          </Link>
          <p className="mb-2 mt-0.5 truncate text-[13px] text-[#6B6E76] max-sm:mb-1.5 max-sm:text-[12px]">
            {[wheel.color || wheel.colorGroup, wheel.tyreSize ? `mit ${wheel.tyreSize}` : '', wheel.certificate].filter(Boolean).join(' · ') || ' '}
          </p>
          <ul className="flex flex-wrap gap-1">
            {specs.map(s => (
              <li key={s.k} className="rounded-[8px] border border-[#EEF0F4] px-1.5 py-0.5 text-[12px] font-semibold tabular-nums text-[#16171A]">
                <span className="mr-1 text-[10.5px] font-medium text-[#6B6E76]">{s.k}</span>
                {s.v}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-4 pb-3.5 max-sm:px-3 max-sm:pb-3">
        <div className="mt-auto pt-3 max-sm:pt-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="shrink-0 font-secondary text-[12px] font-semibold leading-none text-[#1F7A3A]">{setPrice == null ? 'Preis pro Felge' : `${qty} Felgen${set ? ' mit Versand' : ''}`}</span>
            <PriceSparkline points={wheel.price_trend?.points} current={wheel.minPrice} className="shrink-0" width={40} height={16} />
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <span className="font-primary text-[24px] font-semibold leading-none tabular-nums text-[#16171A]">{formatEuro(setPrice ?? best?.price ?? wheel.minPrice)}</span>
            {wheel.maxPrice && wheel.maxPrice > wheel.minPrice ? (
              <span style={{ textDecoration: 'line-through' }} className="font-secondary text-[13px] tabular-nums text-[#6B6E76]">
                {formatEuro(setPrice != null ? goodsPrice({ price: wheel.maxPrice }, qty) : wheel.maxPrice)}
              </span>
            ) : null}
            {savingsLabel ? (
              <span className="sm:hidden">
                <SavingsPercentBadge label={savingsLabel} tooltipPlacement="right" />
              </span>
            ) : null}
          </div>
          {setPrice != null && best ? (
            <span className="mt-1 block font-secondary text-[12px] leading-[16px] text-[#5A5B61]">{formatEuro(best.price)} pro Felge</span>
          ) : null}
          {best ? (
            <span className="mt-1 flex flex-wrap justify-between gap-x-2 font-secondary text-[12px] leading-[16px] text-[#404042]">
              <span className="font-semibold text-[#16171A]">{best.vendor}</span>
              <span>{setShippingLabel(best, qty)}</span>
            </span>
          ) : null}
          <CardOffers offers={wheel.offers} exit={exit} />
        </div>

        <div className="flex flex-col gap-2 pt-2.5 max-sm:pt-2">
          {best ? (
            <VendorExitLink
              {...exit(best, 'Zum besten Preis')}
              className="flex w-full items-center justify-center whitespace-nowrap rounded-[10px] bg-primary-100 px-4 py-[11px] font-secondary text-[14px] font-semibold !text-mono-0 transition hover:opacity-90 max-sm:py-3"
            >
              Zum besten Preis
            </VendorExitLink>
          ) : null}
          <Link
            href={href}
            className="flex w-full items-center justify-center whitespace-nowrap rounded-[10px] border border-[#C9D6FC] px-2 py-2 font-secondary text-[13px] font-semibold text-primary-100 transition-colors hover:bg-[#F5F7FB] max-sm:py-2.5"
          >
            {wheel.offerCount > 1 ? `Alle ${wheel.offerCount} Angebote` : 'Details ansehen'}
          </Link>
        </div>
        <CardShopList offers={wheel.offers} exit={exit} />
      </div>
    </div>
  );
}
