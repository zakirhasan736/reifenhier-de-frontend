'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import OptimizedImage from '@/components/elements/OptimizedImage';
import VendorExitLink from '@/components/elements/VendorExitLink';
import WheelImage from '@/components/wheels/WheelImage';
import { buildVendorExitUrl, onVendorExitClick } from '@/libs/analytics/vendorExit';
import { API_BASE } from '@/libs/autoApi';
import { formatEuro } from '@/libs/money';
import { readMyCar } from '@/libs/myCar';
import { productImageSrc } from '@/libs/productImage';
import { normSize, tyreSizesForRim } from '@/libs/rimTyres';
import { currentTyreSeason } from '@/libs/season';
import { bestSet, setShippingLabel } from '@/libs/setPrice';
import { wheelTitle, type WheelDetail } from '@/libs/wheels';
import { useVisitorUuid } from '@/utils/uuidContext';

const SEASONS = ['Winterreifen', 'Sommerreifen', 'Ganzjahresreifen'] as const;
type Season = (typeof SEASONS)[number];
type Offer = { vendor: string; vendor_id?: string; price: number; delivery_cost?: string | number | null; in_stock?: boolean; affiliate_product_cloak_url?: string };
type Tyre = { _id: string; slug: string; brand_name: string; product_name: string; width: string; height: string; diameter: string; product_image?: string; awin_image_url?: string; merchant_image_url?: string; merchant_thumb_url?: string; offers: Offer[] };
const cache = new Map<Season, Promise<Tyre[]>>();
const load = (season: Season) => {
  let hit = cache.get(season);
  if (!hit) {
    hit = fetch(`${API_BASE}/api/products/cheapest-tyres?kategorie=${season}&limit=15`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { products?: Tyre[] }) => j.products || []);
    hit.catch(() => cache.delete(season));
    cache.set(season, hit);
  }
  return hit;
};
const CARD = 'flex h-full flex-col rounded-[16px] border border-[#E4E7EE] bg-white p-4';
const BTN = 'mt-auto flex w-full items-center justify-center rounded-[10px] bg-primary-100 px-4 py-3 text-[15px] font-semibold !text-white hover:opacity-90';

/**
 * This wheel and the cheapest tyre in a size that fits the rim, as one set with one total.
 * Hidden for complete wheels, for rims without a common size and when no total is certain.
 */
export default function WheelTyreSet({ wheel }: { wheel: WheelDetail }) {
  const uuid = useVisitorUuid();
  const sizes = tyreSizesForRim(wheel.width, wheel.diameter);
  const [season, setSeason] = useState<Season>('Winterreifen');
  const [size, setSize] = useState(sizes[0] || '');
  const [mine, setMine] = useState('');
  const [tyres, setTyres] = useState<Tyre[] | null>(null);
  const [failed, setFailed] = useState(false);
  const wheelSet = bestSet(wheel.offers, 4);

  useEffect(() => {
    setSeason(currentTyreSeason());
    const own = normSize(readMyCar()?.size || '');
    if (own && tyreSizesForRim(wheel.width, wheel.diameter).includes(own)) {
      setSize(own);
      setMine(own);
    }
  }, [wheel.width, wheel.diameter]);
  useEffect(() => {
    let active = true;
    setTyres(null);
    setFailed(false);
    load(season).then(t => { if (active) setTyres(t); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [season]);

  if (wheel.type === 'komplettrad' || !sizes.length || !wheelSet) return null;
  const tyre = tyres?.find(t => `${t.width}/${t.height} R${String(t.diameter).replace(/\D/g, '')}` === size);
  const tyreSet = tyre ? bestSet(tyre.offers, 4) : null;
  const img = tyre ? productImageSrc(tyre.product_image, tyre.awin_image_url, [tyre.merchant_image_url, tyre.merchant_thumb_url]) : null;
  const exit = (o: Offer, product: { id: string; name: string; brand?: string }, source: string) => ({
    href: buildVendorExitUrl({ token: o.affiliate_product_cloak_url || '', productId: product.id, uuid, from: source, vendor: o.vendor, vendorId: o.vendor_id, brand: product.brand, instruction: 'Zum Angebot' }),
    onExit: () => onVendorExitClick({ productId: product.id, productName: product.name, brandName: product.brand, vendor: o.vendor, vendorId: o.vendor_id, source, instruction: 'Zum Angebot', vendorPrice: Number(o.price) }),
  });
  const pill = (on: boolean) => `min-h-10 cursor-pointer rounded-[10px] border px-3.5 text-[14px] font-semibold tabular-nums ${on ? 'border-primary-100 bg-primary-100 !text-white' : 'border-[#DADFE8] bg-white text-[#16171A] hover:border-primary-100'}`;
  const slug = size.replace(/(\d+)\/(\d+) R(\d+)/, '$1-$2-r$3');

  return (
    <section id="satz" aria-labelledby="satz-title" className="scroll-mt-24 rounded-[22px] border border-[#C9D6FC] bg-[#F6F8FF] p-4 md:p-6">
      <h2 id="satz-title" className="font-primary text-[24px] font-semibold leading-[120%] text-[#16171A] md:text-[30px]">Felgen und Reifen als Satz</h2>
      <p className="mt-1 !text-[15px] text-[#404042]">Vier Felgen {wheelTitle(wheel)} und dazu die günstigsten Reifen in Ihrer Größe.</p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <div role="group" aria-label="Reifenart" className="flex flex-wrap gap-1.5">{SEASONS.map(s => <button key={s} type="button" aria-pressed={season === s} onClick={() => setSeason(s)} className={pill(season === s)}>{s.replace('reifen', '').replace('Ganzjahres', 'Ganzjahr')}</button>)}</div>
        <div role="group" aria-label="Reifengröße" className="flex flex-wrap gap-1.5">{sizes.map(s => <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={pill(size === s)}>{s}{s === mine ? ' (mein Auto)' : ''}</button>)}</div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3" aria-live="polite">
        <div className={CARD}>
          <WheelImage sources={[wheel.image, ...(wheel.images || [])]} alt="" className="mx-auto h-[110px] w-auto max-w-full object-contain" />
          <h3 className="mt-3 text-[17px] font-semibold text-[#16171A]">4 Felgen</h3>
          <p className="!text-[14px] text-[#404042]">{wheelSet.offer.vendor}, {setShippingLabel(wheelSet.offer, 4)}</p>
          <p className="mb-3 mt-1 !text-[24px] font-semibold tabular-nums text-[#16171A]">{formatEuro(wheelSet.total)}</p>
          <VendorExitLink {...exit(wheelSet.offer as Offer, { id: wheel._id, name: wheel.name, brand: wheel.brand }, 'felge-satz')} className={BTN}>Felgen im Shop ansehen</VendorExitLink>
        </div>
        <div className={CARD}>
          {tyre && img ? (
            <>
              <OptimizedImage src={img.src} fallbacks={img.fallbacks} alt="" width={160} height={110} className="mx-auto h-[110px] w-auto max-w-full object-contain" />
              <h3 className="mt-3 text-[17px] font-semibold text-[#16171A]">4 {season} {size}</h3>
              <Link href={`/produkte/${tyre.slug}`} className="text-[14px] !text-primary-100 underline">{tyre.brand_name} {tyre.product_name.replace(/^\s*\d{3}\/\d{2}\s*Z?R\s*\d{2}\s*/i, '')}</Link>
              {tyreSet ? (
                <>
                  <p className="!text-[14px] text-[#404042]">{tyreSet.offer.vendor}, {setShippingLabel(tyreSet.offer, 4)}</p>
                  <p className="mb-3 mt-1 !text-[24px] font-semibold tabular-nums text-[#16171A]">{formatEuro(tyreSet.total)}</p>
                  <VendorExitLink {...exit(tyreSet.offer, { id: tyre._id, name: tyre.product_name, brand: tyre.brand_name }, 'felge-satz-reifen')} className={BTN}>Reifen im Shop ansehen</VendorExitLink>
                </>
              ) : <p className="mt-2 !text-[14px] text-[#404042]">Der Shop nennt keine Versandkosten für vier Reifen.</p>}
            </>
          ) : (
            <p className="!text-[15px] text-[#404042]">{failed ? 'Die Reifenpreise konnten gerade nicht geladen werden.' : tyres ? `In ${size} haben wir gerade keine ${season}.` : 'Reifenpreise werden geladen …'}</p>
          )}
        </div>
        <div className="flex h-full flex-col rounded-[16px] border border-[#1F7A3A] bg-[#F1F9F3] p-4">
          <h3 className="text-[17px] font-semibold text-[#16171A]">Zusammen</h3>
          <p className="mt-1 !text-[32px] font-semibold !leading-[120%] tabular-nums text-[#1F7A3A]">{tyreSet ? formatEuro(wheelSet.total + tyreSet.total) : 'Noch kein Preis'}</p>
          <p className="!text-[14px] text-[#404042]">Mit Versand aufs deutsche Festland, ohne Montage.</p>
          <p className="mt-3 !text-[14px] !leading-[150%] text-[#404042]">{tyreSet && tyreSet.offer.vendor !== wheelSet.offer.vendor ? 'Sie bestellen in zwei Shops. ' : ''}Bitte vorher prüfen: Passen Felge und Reifengröße zu Ihrem Auto? Das steht im Fahrzeugschein und im Gutachten der Felge.</p>
          <Link href={`/reifen/${slug}/${season.toLowerCase()}`} className="mt-3 inline-block text-[14px] font-semibold !text-primary-100 underline">Andere {season} in {size}</Link>
        </div>
      </div>
    </section>
  );
}
