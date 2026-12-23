'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, Calculator, Check, ShieldCheck, Truck } from 'lucide-react';
import { MdAddShoppingCart } from 'react-icons/md';
import VendorExitLink from '@/components/elements/VendorExitLink';
import WheelCard from '@/components/elements/cards/WheelCard';
import SavingsPercentBadge from '@/components/elements/SavingsPercentBadge';
import PriceSparkline from '@/components/elements/PriceSparkline';
import StickyOfferBar from '@/components/productpage/StickyOfferBar';
import HighlightOffers, { highlightLabel } from '@/components/offers/HighlightOffers';
import { OfferVendorLogo, paymentDisplayName, resolveOfferPaymentIcons } from '@/components/offers/offerShared';
import BuyTimingBox from '@/components/elements/BuyTimingBox';
import { bestSet, setTotal } from '@/libs/setPrice';
import WheelTyreSet from '@/components/wheels/WheelTyreSet';
import WheelPreview from './WheelPreview';
import WheelImage from './WheelImage';
import WheelPriceChart from './WheelPriceChart';
import { buildVendorExitUrl, onVendorExitClick } from '@/libs/analytics/vendorExit';
import { useVisitorUuid } from '@/utils/uuidContext';
import { formatEuro, shippingCost, shippingForSort, shippingLabel } from '@/libs/money';
import { formatSavingsPercent } from '@/libs/savings';
import { offerDeliveryText } from '@/libs/offerDelivery';
import { TYPE_LABEL, mm, wheelPath, wheelSizeLabel, wheelTitle, type WheelCardData, type WheelDetail, type WheelOffer } from '@/libs/wheels';
import { wheelFaq } from './wheelFaq';

/** Shipping cost; 0 when free or not stated (the text next to it says which). */
const shipping = (o: WheelOffer) => shippingCost(o.delivery_cost) ?? 0;

/** Thumbnail that removes itself when its picture fails or is AWIN's tiny "no image". */
function Thumb({ src, active, onPick }: { src: string; active: boolean; onPick: () => void }) {
  const [bad, setBad] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && (img.naturalWidth === 0 || (img.naturalWidth <= 80 && img.naturalHeight <= 80))) setBad(true);
  }, []);
  if (bad) return null;
  return (
    <button
      type="button"
      onClick={onPick}
      className={`h-16 w-16 shrink-0 overflow-hidden rounded-[10px] border bg-mono-0 p-1 ${active ? 'border-primary-100' : 'border-[#E9ECF3]'}`}
      aria-label="Bild anzeigen"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={src}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className="h-full w-full object-contain"
        onError={() => setBad(true)}
        onLoad={e => e.currentTarget.naturalWidth <= 80 && e.currentTarget.naturalHeight <= 80 && setBad(true)}
      />
    </button>
  );
}

export default function WheelDetailView({ wheel, variants, similar }: { wheel: WheelDetail; variants: WheelCardData[]; similar: WheelCardData[] }) {
  const uuid = useVisitorUuid();
  const images = useMemo(
    () => [wheel.image, ...(wheel.images || [])].filter((v, i, a): v is string => Boolean(v) && a.indexOf(v) === i).slice(0, 8),
    [wheel.image, wheel.images]
  );
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const [sortBy, setSortBy] = useState<'price' | 'total'>('price');
  // the first of this wheel's own photos that really loads — used on the car preview
  const [shownPhoto, setShownPhoto] = useState<string | undefined>(undefined);
  const title = wheelTitle(wheel);
  const fullTitle = `${title} ${wheelSizeLabel(wheel)}${wheel.et !== undefined ? ` ET${mm(wheel.et)}` : ''} ${wheel.pcdLabel || ''}`.trim();
  const offers = useMemo(
    () =>
      wheel.offers
        .filter(o => o.price > 0)
        .slice()
        .sort((a, b) => {
          const stock = Number(a.in_stock === false) - Number(b.in_stock === false);
          if (stock) return stock;
          if (sortBy !== 'total') return a.price - b.price;
          // shops that do not state their shipping cost come last
          const [sa, sb] = [shippingForSort(a.delivery_cost), shippingForSort(b.delivery_cost)];
          if ((sa == null) !== (sb == null)) return sa == null ? 1 : -1;
          return a.price + (sa ?? 0) - (b.price + (sb ?? 0));
        }),
    [wheel.offers, sortBy]
  );
  const best = [...wheel.offers].sort((a, b) => Number(a.in_stock === false) - Number(b.in_stock === false) || a.price - b.price)[0];
  const fourSet = bestSet(wheel.offers, 4);
  const maxPrice = wheel.maxPrice || Math.max(...wheel.offers.map(o => o.price));
  const savingsLabel = wheel.offerCount > 1 ? formatSavingsPercent(wheel.minPrice, maxPrice) : null;
  const faq = wheelFaq(wheel);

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

  const exit = (o: WheelOffer, from: string, instruction = 'Felge zum Angebot') => ({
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

  const payIcons = (o: WheelOffer) =>
    resolveOfferPaymentIcons(o.vendor, o.payment_icons).map((icon: string, i: number) => {
      const display = paymentDisplayName(icon, i);
      return (
        <li key={`${display}-${i}`} className="payment-method-item h-7">
          <span className="tooltip tooltip-top" data-tip={display}>
            <Image src={icon} alt={display} width={45} height={48} loading="lazy" className="h-7 w-auto rounded-[5px] border border-[#EEF0F4] bg-white object-contain" />
          </span>
        </li>
      );
    });

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        {/* gallery */}
        <div className="min-w-0">
          <div className="flex aspect-square items-center justify-center rounded-[22px] bg-[radial-gradient(circle_at_50%_45%,#FFFFFF_0%,#EEF1F6_75%)] p-6">
            <WheelImage
              key={picked || 'auto'}
              sources={picked ? [picked, ...images] : images}
              alt={`${fullTitle} ${wheel.color || ''}`.trim()}
              eager
              onResolved={src => !picked && setShownPhoto(src)}
              className="h-full max-h-[460px] w-auto max-w-full object-contain mix-blend-multiply"
            />
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map(src => (
                <Thumb key={src} src={src} active={picked === src} onPick={() => setPicked(src)} />
              ))}
            </div>
          ) : null}
        </div>

        {/* buy box */}
        <div className="min-w-0">
          <p className="font-secondary text-[13px] font-semibold uppercase tracking-wide text-[#6B6E76]">
            {wheel.brand} · {TYPE_LABEL[wheel.type]}
          </p>
          <h1 className="mt-1 font-primary text-[26px] font-semibold leading-tight text-[#16171A] md:text-[32px]">{fullTitle}</h1>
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

          <div className="mt-5 rounded-[18px] border border-[#E9ECF3] bg-[#F7F8FB] p-4 md:p-5">
            <p className="font-secondary text-[12px] font-semibold uppercase tracking-wide text-[#404042]">Bester Preis</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="font-primary text-[32px] font-semibold tabular-nums text-[#16171A]">{formatEuro(wheel.minPrice)}</span>
              {maxPrice > wheel.minPrice ? (
                <span style={{ textDecoration: 'line-through' }} className="text-[16px] tabular-nums text-[#9AA0A8]">
                  {formatEuro(maxPrice)}
                </span>
              ) : null}
              {savingsLabel ? <SavingsPercentBadge label={savingsLabel} tooltipPlacement="right" /> : null}
            </div>
            <p className="text-[14px] text-[#404042]">
              pro Felge inkl. MwSt. ·{' '}
              <b className="tabular-nums text-[#16171A]">{fourSet ? `4 Felgen mit Versand: ${formatEuro(fourSet.total)}` : `4 Felgen: ${formatEuro(wheel.minPrice * 4)}`}</b>
              {fourSet && fourSet.offer.vendor !== best?.vendor ? ` bei ${fourSet.offer.vendor}` : ''}
            </p>
            <p className="mt-0.5 text-[13px] text-[#6B6E76]">
              Angebote ab {formatEuro(wheel.minPrice)} bei {wheel.offerCount} {wheel.offerCount === 1 ? 'Händler' : 'Händlern'}
            </p>
            <PriceSparkline points={wheel.price_trend?.points} current={wheel.minPrice} className="mt-2" />
            <BuyTimingBox points={wheel.price_trend?.points} current={wheel.minPrice} historyHref="#preisverlauf" className="mt-3" />

            {best ? (
              <>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E4E7F0] pt-4 text-[14px] text-[#404042]">
                  bei
                  {best.vendor_logo && best.vendor_logo !== '0' ? (
                    <OfferVendorLogo vendor={best.vendor} vendorLogo={best.vendor_logo} className="h-[32px] w-auto max-w-[120px] rounded-lg border border-[#E4E5EA] bg-white object-contain p-1" />
                  ) : null}
                  <b className="text-[#16171A]">{best.vendor}</b>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#E4E5EA] bg-white px-2 py-0.5 text-[12px]">
                    <Truck size={13} /> {shippingLabel(best.delivery_cost)}
                  </span>
                </div>
                <VendorExitLink
                  {...exit(best, 'felge-detail-cta')}
                  hand
                  id="wheel-main-cta"
                  className="primary-button-state mt-3 flex w-full items-center justify-center gap-1.5 rounded-[12px] bg-primary-100 py-3.5 pl-5 pr-12 text-[16px] font-semibold !text-mono-0"
                >
                  <span className="truncate">Zum Angebot <span className="max-sm:hidden">bei {best.vendor}</span></span>
                </VendorExitLink>
                <HighlightOffers offers={wheel.offers} refs={wheel.highlight_offers} exit={o => exit(o, 'felge-detail-highlight')} />
                <ul className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Zahlungsmethoden">
                  {payIcons(best)}
                </ul>
              </>
            ) : null}
            <ul className="mt-3 grid gap-1.5 text-[13px] text-[#404042] sm:grid-cols-2">
              <li className="flex items-center gap-1.5"><Truck size={15} className="text-primary-100" /> {offerDeliveryText(best) || 'Lieferzeit beim Shop'}</li>
              <li className="flex items-center gap-1.5"><BadgeCheck size={15} className="text-primary-100" /> {wheel.offerCount} {wheel.offerCount === 1 ? 'Shop' : 'Shops'} im Vergleich</li>
              <li className="flex items-center gap-1.5 sm:col-span-2"><ShieldCheck size={15} className="text-primary-100" /> Vor dem Kauf Freigabe (ABE/Gutachten) für Ihr Auto prüfen</li>
            </ul>
            <a href="#angebote" className="mt-3 inline-block text-[14px] font-semibold !text-primary-100 hover:underline">
              Alle {wheel.offerCount} Angebote vergleichen ↓
            </a>
          </div>
        </div>
      </div>

      {/* offers — same cards as the tyre product page */}
      <section id="angebote" className="scroll-mt-24 rounded-[22px] bg-[#F6F8FC] p-4 md:p-6">
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-primary text-[24px] font-semibold leading-[120%] text-[#16171A] md:text-[30px]">Bestes Angebot</h2>
            <p className="!text-[14px] text-[#6B6E76] md:!text-[16px]">
              {wheel.offerCount} {wheel.offerCount === 1 ? 'Angebot' : 'Angebote'} für {fullTitle} – Preise pro Felge inkl. MwSt.
            </p>
          </div>
          <label className="flex min-w-0 items-center gap-2 text-[14px] text-[#404042]">
            Sortieren
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as 'price' | 'total')}
              className="rounded-[10px] border border-[#DADFE8] bg-white px-3 py-2 text-[14px]"
            >
              <option value="price">Preis aufsteigend</option>
              <option value="total">Preis inkl. Versand</option>
            </select>
          </label>
        </div>
        <div className="flex flex-col gap-3">
          {offers.map((o, index) => {
            const del = shipping(o);
            const label = highlightLabel(o, wheel.highlight_offers);
            const outOfStock = o.in_stock === false;
            const isBest = index === 0 && !outOfStock && sortBy === 'price';
            const ex = exit(o, 'felge-detail-liste');
            const sav = formatSavingsPercent(o.price, maxPrice);
            return (
              <div
                key={`${o.vendor_id || o.vendor}-${index}`}
                className={`offer-product-card-item relative rounded-[16px] border bg-white p-4 transition-shadow hover:shadow-[0_12px_28px_-18px_rgba(16,24,40,0.35)] md:p-5 ${
                  isBest ? 'border-primary-100 shadow-[0_0_0_1px_var(--primary-color)]' : 'border-[#E9ECF3]'
                } ${outOfStock ? 'opacity-70' : ''}`}
              >
                {isBest ? (
                  <span className="absolute -top-2.5 left-4 rounded-full bg-primary-100 px-2.5 py-0.5 text-[11px] font-semibold !text-white">Bester Preis</span>
                ) : label && !outOfStock ? (
                  <span className="absolute -top-2.5 left-4 rounded-full bg-[#1F7A3A] px-2.5 py-0.5 text-[11px] font-semibold !text-white">{label}</span>
                ) : null}
                <div className="grid grid-cols-2 items-center gap-x-4 gap-y-3 md:grid-cols-12 [&>*]:min-w-0">
                  <div className="col-span-1 md:col-span-2">
                    <VendorExitLink {...ex} className="inline-flex items-center">
                      <OfferVendorLogo vendor={o.vendor} vendorLogo={o.vendor_logo} className="h-[32px] w-[110px] object-contain object-left md:h-[36px] md:w-[130px]" />
                    </VendorExitLink>
                    {outOfStock ? <span className="mt-1 block text-[11px] font-semibold text-[#B42318]">Nicht auf Lager</span> : null}
                  </div>
                  <div className="col-span-1 text-right md:col-span-3 md:text-left">
                    <div className="flex flex-wrap items-center justify-end gap-2 md:justify-start">
                      <VendorExitLink {...ex} className="text-[22px] font-semibold tabular-nums text-[#16171A] hover:underline md:text-[24px]">
                        {formatEuro(o.price)}
                      </VendorExitLink>
                      {sav ? <SavingsPercentBadge label={sav} tooltipPlacement="right" /> : null}
                    </div>
                    <p className="mt-0.5 !text-[12px] !tracking-normal text-[#6B6E76]">
                      {del ? `${formatEuro(o.price)} + ${formatEuro(del)} = ${formatEuro(o.price + del)} (inkl. Versand)` : shippingLabel(o.delivery_cost)}
                    </p>
                    {setTotal(o, 4) != null ? (
                      <p className="mt-0.5 !text-[12px] !tracking-normal font-medium text-[#404042]">
                        4 Felgen mit Versand: <span className="whitespace-nowrap font-semibold tabular-nums">{formatEuro(setTotal(o, 4))}</span>
                      </p>
                    ) : null}
                  </div>
                  <ul className="col-span-2 flex flex-col gap-1.5 text-[13px] text-[#404042] md:col-span-3">
                    <li className="flex items-center gap-2"><Truck size={15} className="shrink-0 text-[#6B6E76]" /> Lieferung: {offerDeliveryText(o) || 'siehe Shop'}</li>
                    <li className="flex items-center gap-2"><Check size={15} className="shrink-0 text-[#1F7A3A]" /> {del ? `Versandkosten: ${formatEuro(del)}` : shippingLabel(o.delivery_cost)}</li>
                  </ul>
                  <div className="col-span-2 md:col-span-2">
                    <span className="sr-only">Zahlungsmethoden:</span>
                    <VendorExitLink {...ex} className="block max-w-full">
                      <ul className="flex flex-wrap items-center gap-1.5" aria-label="Zahlungsmethoden">{payIcons(o)}</ul>
                    </VendorExitLink>
                  </div>
                  <div className="col-span-2 flex flex-col items-stretch gap-1 md:col-span-2 md:items-center">
                    <VendorExitLink
                      {...ex}
                      hand
                      className="primary-button-state inline-flex h-12 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] bg-primary-100 px-4 pr-9 text-[14px] font-semibold !text-white md:h-10"
                    >
                      <MdAddShoppingCart className="text-[18px]" /> Zum Angebot
                    </VendorExitLink>
                    <VendorExitLink {...ex} className="inline-flex min-h-12 items-center justify-center px-3 py-1 text-[14px] font-medium !text-primary-100 hover:underline md:min-h-0 md:text-[13px]">
                      Shop Informationen
                    </VendorExitLink>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[12px] text-[#6B6E76]">Preise und Verfügbarkeit laut Händler-Produktdaten, täglich aktualisiert; beim Shop können sie abweichen. Reifexa erhält bei einem Kauf eine Provision – der Preis für Sie bleibt gleich.</p>
      </section>

      <WheelTyreSet wheel={wheel} />

      {/* price history */}
      <section id="preisverlauf" className="rounded-[22px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-6">
        <h2 className="mb-3 font-primary text-[22px] font-semibold text-[#16171A]">Preisentwicklung {title}</h2>
        <WheelPriceChart points={wheel.price_trend?.points} current={wheel.minPrice} />
      </section>

      {/* live preview */}
      <section className="rounded-[22px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-primary-100">Live-Vorschau</p>
            <h2 className="text-[22px] font-semibold text-[#16171A]">So sieht {title} am Auto aus</h2>
          </div>
          <p className="text-[13px] text-[#6B6E76]">Karosserie und Lackfarbe wählen</p>
        </div>
        <WheelPreview image={shownPhoto || wheel.image} rimInch={wheel.diameter} title={title} />
      </section>

      {/* specs + guide */}
      <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-5">
          <h2 className="mb-2 text-[20px] font-semibold text-[#16171A]">Produktinformation</h2>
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
          <div className="rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 text-[14.5px] leading-[165%] text-[#404042]">
            <h2 className="mb-1.5 text-[17px] font-semibold text-[#16171A]">Was die Angaben bedeuten</h2>
            <p>
              <b>{wheelSizeLabel(wheel)}</b>: {mm(wheel.width)} Zoll Maulweite, {wheel.diameter} Zoll Durchmesser.
              {wheel.et !== undefined ? <> <b>ET{mm(wheel.et)}</b>: die Felgenmitte liegt {mm(wheel.et)} mm von der Anlagefläche entfernt – je größer die ET, desto weiter innen sitzt das Rad.</> : null}
              {wheel.pcdLabel ? <> <b>LK {wheel.pcdLabel}</b>: {wheel.pcdLabel.split('x')[0]} Radschrauben auf einem Kreis von {wheel.pcdLabel.split('x')[1]} mm – muss exakt zum Auto passen.</> : null}
              {wheel.centerBore ? <> <b>ML {mm(wheel.centerBore)}</b>: Mittenloch; ist es größer als die Radnabe, braucht es Zentrierringe.</> : null}
            </p>
          </div>
          {wheel.description ? (
            <div className="rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 text-[14.5px] leading-[165%] text-[#404042]">
              <h2 className="mb-1.5 text-[17px] font-semibold text-[#16171A]">Beschreibung</h2>
              <p className="line-clamp-[10] whitespace-pre-line">{wheel.description}</p>
            </div>
          ) : null}
        </div>
      </section>

      {/* FAQ (also as FAQPage JSON-LD on the page) */}
      <section className="rounded-[22px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-6">
        <h2 className="mb-3 text-[22px] font-semibold text-[#16171A]">Häufige Fragen zu {title}</h2>
        <div className="flex flex-col divide-y divide-[#F0F1F5]">
          {faq.map(f => (
            <details key={f.q} className="group py-3">
              <summary className="cursor-pointer list-none text-[15.5px] font-semibold text-[#16171A] marker:hidden">
                {f.q}
              </summary>
              <p className="mt-2 text-[14.5px] leading-[165%] text-[#404042]">{f.a}</p>
            </details>
          ))}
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

      {best ? (
        <StickyOfferBar
          watchId="wheel-main-cta"
          title={fullTitle}
          price={formatEuro(wheel.minPrice)}
          vendor={best.vendor}
          offerCount={wheel.offerCount}
          {...exit(best, 'felge-detail-sticky-bar')}
        />
      ) : null}
    </div>
  );
}
