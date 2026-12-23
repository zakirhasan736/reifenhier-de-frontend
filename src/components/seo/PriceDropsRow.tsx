import Link from 'next/link'
import OptimizedImage from '@/components/elements/OptimizedImage'
import { fetchPriceDrops, modelName } from '@/libs/priceDrops'
import { productImageSrc } from '@/libs/productImage'

const euro = (n: number) => `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`

/** Feed names → names people know: "reifen DE" is reifen.de. */
const shopName = (v: string) => (/^reifen DE$/i.test(v) ? 'reifen.de' : v.replace(/ (DE|EU)$/, ''))

/**
 * Three tyres whose best price really fell: one row, three columns, on phones
 * too. Renders nothing when there are fewer than three honest drops.
 */
export default async function PriceDropsRow({ category, className = '' }: { category?: string; className?: string }) {
  const data = await fetchPriceDrops(category, 3)
  if (!data || data.drops.length < 3) return null
  const day = new Date(data.checked_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' })

  return (
    <section className={`custom-container ${className}`} aria-labelledby="preis-gefallen-title">
      <h2 id="preis-gefallen-title" className="text-[21px] font-semibold leading-[120%] text-[#16171A] md:text-[28px]">
        {data.category}: jetzt günstiger als vor 30 Tagen
      </h2>
      <ul className="mt-4 grid grid-cols-3 gap-2 md:mt-5 md:gap-5">
        {data.drops.map(d => {
          const img = productImageSrc(d.product_image, d.awin_image_url, [d.merchant_image_url, d.merchant_thumb_url])
          return (
            <li key={d.slug} className="min-w-0">
              <Link
                href={`/produkte/${encodeURIComponent(d.slug)}`}
                className="group flex h-full flex-col rounded-[14px] border border-[#E1E5EE] bg-mono-0 p-2.5 transition-colors hover:border-primary-100 md:flex-row md:items-center md:gap-5 md:rounded-[18px] md:p-5"
              >
                <span className="relative block h-[92px] w-full shrink-0 md:h-[150px] md:w-[108px]">
                  <OptimizedImage src={img.src} fallbacks={img.fallbacks} alt={`${modelName(d)} ${d.size}`} fill sizes="(max-width: 768px) 30vw, 108px" className="object-contain" />
                </span>
                <span className="mt-2 flex min-w-0 flex-1 flex-col md:mt-0">
                  <span className="line-clamp-2 min-h-[32px] break-words text-[12px] font-medium leading-[16px] text-[#404042] md:min-h-0 md:text-[16px] md:leading-[1.35]">{modelName(d)}</span>
                  <span className="mt-0.5 text-[12.5px] font-semibold text-[#16171A] md:text-[16px]">{d.size}</span>
                  <span className="mt-1.5 text-[11px] leading-tight text-[#5A5B61] md:mt-3 md:text-[14px]">vor 30 Tagen <span className="whitespace-nowrap max-md:block">{euro(d.before)}</span></span>
                  <span className="text-[17px] font-bold leading-[1.25] tabular-nums tracking-[-0.02em] text-[#1F7A3A] md:text-[28px]">{euro(d.now)}</span>
                  <span className="mt-1 self-start rounded-full bg-[#E8F5EC] px-2 py-0.5 text-[11px] font-semibold text-[#1F7A3A] md:text-[13px]"><span className="md:hidden">−{d.percent} %</span><span className="max-md:hidden">{d.percent} % günstiger</span></span>
                  <span className="mt-1.5 break-words text-[10.5px] leading-tight text-[#5A5B61] md:mt-2 md:text-[14px]"><span className="max-md:hidden">bei </span>{shopName(d.vendor)}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="mt-2.5 text-[12px] leading-[1.5] text-[#5A5B61] md:text-[13px]">
        Preis pro Reifen, ggf. zzgl. Versand. Stand {day}, Änderungen möglich.{' '}
        <Link href={`/produkte?kategorie=${encodeURIComponent(data.category)}`} className="text-primary-100 underline underline-offset-2">
          Alle {data.category} vergleichen
        </Link>
      </p>
    </section>
  )
}
