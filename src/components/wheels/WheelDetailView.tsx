'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BadgeCheck, Calculator, Check, ShieldCheck, Truck } from 'lucide-react';
import OptimizedImage from '@/components/elements/OptimizedImage';
import VendorExitLink from '@/components/elements/VendorExitLink';
import WheelCard from '@/components/elements/cards/WheelCard';
import WheelPreview from './WheelPreview';
import { buildVendorExitUrl, onVendorExitClick } from '@/libs/analytics/vendorExit';
import { useVisitorUuid } from '@/utils/uuidContext';
import { formatEuro } from '@/libs/money';
import { offerDeliveryText } from '@/libs/offerDelivery';
import { TYPE_LABEL, mm, wheelPath, wheelSizeLabel, wheelTitle, type WheelCardData, type WheelDetail } from '@/libs/wheels';

export default function WheelDetailView({ wheel, variants, similar }: { wheel: WheelDetail; variants: WheelCardData[]; similar: WheelCardData[] }) {
  const uuid = useVisitorUuid();
  const images = [wheel.image, ...(wheel.images || [])].filter((v, i, a): v is string => Boolean(v) && a.indexOf(v) === i).slice(0, 6);
  const [img, setImg] = useState(images[0]);
  const title = wheelTitle(wheel);
  const best = wheel.offers[0];
  const set4 = wheel.minPrice * 4;

  const specs: [string, string][] = [
    ['Art', TYPE_LABEL[wheel.type]],
    ['Größe', `${wheelSizeLabel(wheel)} Zoll`],
    ['Felgenbreite', `${mm(wheel.width)}J`],
    ['Durchmesser', `${wheel.diameter} Zoll`],
    ['Einpresstiefe (ET)', wheel.et !== undefined ? `${mm(wheel.et)} mm` : ''],
    ['Lochkreis (LK)', wheel.pcdLabel || ''],
    ['Mittenloch (ML)', wheel.centerBore ? `${mm(wheel.centerBore)} mm` : ''],
    ['Farbe', [wheel.color, wheel.colorGroup && wheel.colorGroup !== wheel.color ? `(${wheel.colorGroup})` : ''].filter(Boolean).join(' ')],
    ['Reifen', wheel.tyreSize || ''],
    ['Traglast', wheel.loadKg ? `${wheel.loadKg} kg` : ''],
    ['Freigabe', wheel.certificate || ''],
    ['EAN', wheel.ean || ''],
  ];

  const exit = (o: (typeof wheel.offers)[number], from: string) => ({
    href: buildVendorExitUrl({
      token: o.affiliate_product_cloak_url || '',
      productId: wheel._id,
      uuid,
      from,
      vendor: o.vendor,
      vendorId: o.vendor_id,
      brand: wheel.brand,
      instruction: 'Felge zum Angebot',
    }),
    onExit: () =>
      onVendorExitClick({
        productId: wheel._id,
        productName: wheel.name,
        brandName: wheel.brand,
        vendor: o.vendor,
        vendorId: o.vendor_id,
        source: from,
        instruction: 'Felge zum Angebot',
        vendorPrice: o.price,
      }),
  });

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        {/* gallery */}
        <div className="min-w-0">
          <div className="flex aspect-square items-center justify-center rounded-[22px] bg-[radial-gradient(circle_at_50%_45%,#FFFFFF_0%,#EEF1F6_75%)] p-6">
            <OptimizedImage
              src={img || '/images/wheel-placeholder.svg'}
              fallback="/images/wheel-placeholder.svg"
              alt={`${title} ${wheelSizeLabel(wheel)} ${wheel.color || ''}`}
              width={520}
              height={520}
              priority
              sizes="(max-width: 1024px) 90vw, 520px"
              className="h-full max-h-[460px] w-auto object-contain mix-blend-multiply"
            />
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map(src => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImg(src)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-[10px] border bg-mono-0 p-1 ${img === src ? 'border-primary-100' : 'border-[#E9ECF3]'}`}
                >
                  <OptimizedImage src={src} alt="" width={60} height={60} className="h-full w-full object-contain" fallback="/images/wheel-placeholder.svg" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* buy box */}
        <div className="min-w-0">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-[#6B6E76]">
            {wheel.brand} · {TYPE_LABEL[wheel.type]}
          </p>
          <h1 className="mt-1 text-[26px] font-semibold leading-tight text-[#16171A] md:text-[32px]">
            {title} {wheelSizeLabel(wheel)}
            {wheel.et !== undefined ? ` ET${mm(wheel.et)}` : ''} {wheel.pcdLabel}
          </h1>
          {wheel.color ? <p className="mt-1 text-[15px] text-[#404042]">{wheel.color}</p> : null}

          <ul className="mt-4 flex flex-wrap gap-1.5">
            {[
              ['Größe', `${wheelSizeLabel(wheel)}″`],
              ['ET', wheel.et !== undefined ? mm(wheel.et) : ''],
              ['LK', wheel.pcdLabel || ''],
              ['ML', wheel.centerBore ? mm(wheel.centerBore) : ''],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <li key={k} className="rounded-[10px] border border-[#E9ECF3] bg-mono-0 px-2.5 py-1.5 text-[14px] font-semibold tabular-nums text-[#16171A]">
                  <span className="mr-1 text-[12px] font-medium text-[#6B6E76]">{k}</span>
                  {v}
                </li>
              ))}
          </ul>

          <div className="mt-5 rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-[#067647]">Bester Preis</p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="text-[32px] font-semibold tabular-nums text-[#16171A]">{formatEuro(wheel.minPrice)}</span>
              <span className="text-[14px] text-[#404042]">pro Felge · bei {best?.vendor}</span>
            </p>
            <p className="text-[14px] text-[#404042]">
              Satz (4 Felgen): <b className="tabular-nums text-[#16171A]">{formatEuro(set4)}</b>
            </p>
            {best ? (
              <VendorExitLink
                {...exit(best, 'felge-detail-cta')}
                hand
                className="mt-4 flex w-full items-center justify-center rounded-[12px] bg-primary-100 py-3.5 pl-5 pr-12 text-[16px] font-semibold !text-mono-0"
              >
                <span className="truncate">Zum Angebot <span className="max-sm:hidden">bei {best.vendor}</span></span>
              </VendorExitLink>
            ) : null}
            <ul className="mt-3 grid gap-1.5 text-[13px] text-[#404042] sm:grid-cols-2">
              <li className="flex items-center gap-1.5"><Truck size={15} className="text-primary-100" /> {offerDeliveryText(best) || 'Lieferzeit beim Shop'}</li>
              <li className="flex items-center gap-1.5"><BadgeCheck size={15} className="text-primary-100" /> {wheel.offerCount} {wheel.offerCount === 1 ? 'Shop' : 'Shops'} im Vergleich</li>
              <li className="flex items-center gap-1.5 sm:col-span-2"><ShieldCheck size={15} className="text-primary-100" /> Vor dem Kauf Freigabe (ABE/Gutachten) für Ihr Auto prüfen</li>
            </ul>
          </div>
        </div>
      </div>

      {/* live preview */}
      <section className="rounded-[22px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-primary-100">Live-Vorschau</p>
            <h2 className="text-[22px] font-semibold text-[#16171A]">So sieht {title} am Auto aus</h2>
          </div>
          <p className="text-[13px] text-[#6B6E76]">Karosserie und Lackfarbe wählen</p>
        </div>
        <WheelPreview image={wheel.image} rimInch={wheel.diameter} title={title} />
      </section>

      {/* offers */}
      <section>
        <h2 className="mb-3 text-[22px] font-semibold text-[#16171A]">Alle Angebote ({wheel.offers.length})</h2>
        <ul className="flex flex-col gap-2">
          {wheel.offers.map((o, i) => (
            <li key={o.vendor_id || o.vendor} className="flex flex-wrap items-center gap-3 rounded-[16px] border border-[#E9ECF3] bg-mono-0 p-3 md:p-4">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-[15px] font-semibold text-[#16171A]">
                  {o.vendor}
                  {i === 0 ? <span className="rounded-full bg-[#E6F6EC] px-2 py-0.5 text-[11px] font-bold text-[#067647]">Bester Preis</span> : null}
                </p>
                <p className="text-[13px] text-[#404042]">
                  {o.in_stock !== false ? (
                    <span className="inline-flex items-center gap-1 text-[#067647]"><Check size={13} /> lieferbar</span>
                  ) : (
                    <span className="text-[#B42318]">nicht lieferbar</span>
                  )}
                  {offerDeliveryText(o) ? ` · ${offerDeliveryText(o)}` : ''}
                  {o.delivery_cost === '0' || o.delivery_cost === '0.00' ? ' · versandkostenfrei' : ''}
                </p>
              </div>
              <span className="text-[20px] font-semibold tabular-nums text-[#16171A]">{formatEuro(o.price)}</span>
              <VendorExitLink {...exit(o, 'felge-detail-liste')} className="w-full rounded-[12px] bg-primary-100 px-5 py-2.5 text-center text-[14px] font-semibold !text-mono-0 sm:w-auto">
                Zum Angebot
              </VendorExitLink>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px] text-[#6B6E76]">Preise pro Felge inkl. MwSt., Stand der Partner-Produktdaten. Preise und Verfügbarkeit können beim Shop abweichen.</p>
      </section>

      {/* specs */}
      <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-5">
          <h2 className="mb-2 text-[20px] font-semibold text-[#16171A]">Technische Daten</h2>
          <dl className="divide-y divide-[#F0F1F5] text-[14.5px]">
            {specs.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2">
                <dt className="text-[#6B6E76]">{k}</dt>
                <dd className="text-right font-semibold tabular-nums text-[#16171A]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-col gap-3">
          <Link href="/felgenrechner" className="flex items-center gap-3 rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 hover:border-primary-100">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#EEF3FF] text-primary-100"><Calculator size={20} /></span>
            <span className="min-w-0">
              <span className="block font-semibold text-[#16171A]">Passt die Felge? Felgenrechner</span>
              <span className="block text-[13.5px] text-[#404042]">Abstand zu Kotflügel und Federbein mit {wheelSizeLabel(wheel)} ET{wheel.et ?? '?'} prüfen.</span>
            </span>
          </Link>
          {wheel.description ? (
            <div className="rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 text-[14.5px] leading-[165%] text-[#404042]">
              <h2 className="mb-1.5 text-[17px] font-semibold text-[#16171A]">Beschreibung</h2>
              <p className="line-clamp-[10] whitespace-pre-line">{wheel.description}</p>
            </div>
          ) : null}
        </div>
      </section>

      {variants.length ? (
        <section>
          <h2 className="mb-3 text-[22px] font-semibold text-[#16171A]">{title} in anderen Größen &amp; Farben</h2>
          <div className="flex flex-wrap gap-2">
            {variants.map(v => (
              <Link key={v._id} href={wheelPath(v)} className="rounded-[12px] border border-[#E4E5EA] bg-mono-0 px-3 py-2 hover:border-primary-100">
                <span className="block text-[14px] font-semibold tabular-nums text-[#16171A]">
                  {wheelSizeLabel(v)}″ ET{v.et ?? '–'} · {v.pcdLabel}
                </span>
                <span className="block text-[12px] text-[#404042]">{v.color || v.colorGroup} · ab {formatEuro(v.minPrice)}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {similar.length ? (
        <section>
          <h2 className="mb-3 text-[22px] font-semibold text-[#16171A]">Ähnliche Felgen ({wheel.diameter} Zoll, LK {wheel.pcdLabel})</h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.slice(0, 8).map(w => (
              <li key={w._id}><WheelCard wheel={w} from="felge-aehnlich" /></li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
