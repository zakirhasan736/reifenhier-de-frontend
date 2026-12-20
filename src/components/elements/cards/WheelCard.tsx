'use client';

import Link from 'next/link';
import { Check, Eye } from 'lucide-react';
import WheelImage from '@/components/wheels/WheelImage';
import PriceSparkline from '@/components/elements/PriceSparkline';
import SavingsPercentBadge from '@/components/elements/SavingsPercentBadge';
import { formatSavingsPercent } from '@/libs/savings';
import VendorExitLink from '@/components/elements/VendorExitLink';
import { buildVendorExitUrl, onVendorExitClick } from '@/libs/analytics/vendorExit';
import { useVisitorUuid } from '@/utils/uuidContext';
import { formatEuro } from '@/libs/money';
import { TYPE_LABEL, mm, wheelPath, wheelSizeLabel, wheelTitle, type WheelCardData } from '@/libs/wheels';

/**
 * Wheel card — same visual language as the tyre ProductCard (image stage,
 * brand row, title, spec chips, price, "Alle Angebote", 3 cheapest shops) and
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

  return (
    <div className="product-card-item flex h-full w-full flex-col overflow-hidden rounded-[16px] border border-[#EEF0F4] bg-mono-0 transition-shadow hover:shadow-[0_12px_30px_-16px_rgba(22,23,26,0.35)]">
      <div className="flex flex-col max-sm:flex-row max-sm:items-start max-sm:gap-3 max-sm:px-3 max-sm:pt-3">
        <div className="relative p-2.5 max-sm:w-[104px] max-sm:shrink-0 max-sm:p-0">
          <Link
            href={href}
            className="relative flex h-[170px] w-full items-center justify-center overflow-hidden rounded-[12px] bg-[radial-gradient(circle_at_50%_45%,#FFFFFF_0%,#EEF1F6_75%)] max-sm:h-[112px]"
            aria-label={title}
          >
            <WheelImage
              sources={[wheel.image, ...(wheel.images || [])]}
              alt={`${title} ${wheelSizeLabel(wheel)} ${wheel.color || ''}`.trim()}
              className="h-[150px] w-auto max-w-full object-contain mix-blend-multiply max-sm:h-[92px] max-sm:max-w-[96px]"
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

      <div className="flex flex-1 flex-col px-4 max-sm:px-3">
        <div className="mt-auto pt-3">
          <div className="product-price flex items-end justify-between gap-2">
            <div className="flex flex-col">
              <span className="mb-1 font-secondary text-[12px] leading-none text-[#6B6E76]">Ab · pro Felge</span>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-primary text-[22px] font-semibold leading-none tabular-nums text-[#16171A] max-sm:text-[20px]">{formatEuro(wheel.minPrice)}</span>
                {wheel.maxPrice && wheel.maxPrice > wheel.minPrice ? (
                  <span style={{ textDecoration: 'line-through' }} className="font-secondary text-[14px] tabular-nums text-[#9AA0A8]">
                    {formatEuro(wheel.maxPrice)}
                  </span>
                ) : null}
                {savingsLabel ? (
                  <span className="sm:hidden">
                    <SavingsPercentBadge label={savingsLabel} tooltipPlacement="right" />
                  </span>
                ) : null}
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-[#EEF2FF] px-2 py-1 font-secondary text-[11px] font-semibold text-primary-100">
              {wheel.offerCount} {wheel.offerCount === 1 ? 'Angebot' : 'Angebote'}
            </span>
          </div>
          <PriceSparkline points={wheel.price_trend?.points} current={wheel.minPrice} className="mt-2 max-sm:mt-1.5" />
        </div>
        <Link
          href={href}
          className="mt-2.5 flex w-full items-center justify-center rounded-[10px] bg-primary-100 px-4 py-[11px] text-[14px] font-semibold !text-mono-0 transition-opacity hover:opacity-90 max-sm:py-2.5 max-sm:text-[13px]"
        >
          Details &amp; Angebote
        </Link>
      </div>

      <div className="px-4 pb-4 max-sm:px-3 max-sm:pb-3">
        {wheel.offers?.length ? (
          <div className="mt-3 rounded-[12px] bg-[#F7F8FB] p-2.5 max-sm:mt-2.5 max-sm:p-2">
            <p className="mb-1.5 text-left font-secondary !text-[12px] font-semibold leading-[140%] !text-[#6B6E76] max-sm:mb-1">
              Direkt zum günstigsten Angebot
            </p>
            <ul className="flex flex-col gap-1 max-sm:gap-0.5">
              {wheel.offers.slice(0, 3).map(o => (
                <li key={o.vendor_id || o.vendor} className="rounded-[8px] bg-mono-0">
                  <VendorExitLink
                    href={buildVendorExitUrl({
                      token: o.affiliate_product_cloak_url || '',
                      productId: wheel._id,
                      uuid,
                      from,
                      vendor: o.vendor,
                      vendorId: o.vendor_id,
                      brand: wheel.brand,
                      instruction: 'Felge direkt zum Angebot',
                    })}
                    onExit={() =>
                      onVendorExitClick({
                        productId: wheel._id,
                        productName: wheel.name,
                        brandName: wheel.brand,
                        vendor: o.vendor,
                        vendorId: o.vendor_id,
                        source: from,
                        instruction: 'Felge direkt zum Angebot',
                        vendorPrice: o.price,
                      })
                    }
                    className="flex w-full items-center justify-between gap-3 px-2 py-1.5 font-secondary text-[13px] leading-[140%] text-primary-100 underline underline-offset-2 hover:bg-[#F5F8FF] max-sm:py-1"
                  >
                    <span className="min-w-0 truncate text-left font-medium">{o.vendor}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums">
                      {o.in_stock !== false ? <Check size={12} className="text-[#12B76A]" /> : null}
                      {formatEuro(o.price)}
                    </span>
                  </VendorExitLink>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
