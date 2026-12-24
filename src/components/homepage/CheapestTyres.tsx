'use client';

import QuantitySwitch from '@/components/elements/QuantitySwitch';
import Link from 'next/link';
import { useRef, useState } from 'react';
import ProductCard from '@/components/elements/cards/ProductCard';
import SsrCarousel from '@/components/elements/SsrCarousel';
import { cardProps } from '@/libs/cardProps';
import type { Product } from '@/types/product';

const API = (process.env.NEXT_PUBLIC_API_URL || 'https://api.reifexa.de').replace(/\/$/, '');
const SEASONS = [
  { category: 'Winterreifen', short: 'Winter', href: '/winterreifen' },
  { category: 'Sommerreifen', short: 'Sommer', href: '/sommerreifen' },
  { category: 'Ganzjahresreifen', short: 'Ganzjahr', href: '/ganzjahresreifen' },
];

/**
 * Slider with the cheapest tyre of each common size and its three cheapest shops.
 * Starts with the season chosen in /ops (server-rendered); visitors can switch.
 */
export default function CheapestTyres({ category, products }: { category: string; products: Product[] }) {
  const loaded = useRef<Record<string, Product[]>>({ [category]: products });
  const [shown, setShown] = useState({ category, products });
  const [busy, setBusy] = useState('');
  const [failed, setFailed] = useState(false);
  const wanted = useRef(category);

  async function choose(next: string) {
    if (next === wanted.current && !failed) return;
    wanted.current = next;
    setFailed(false);
    if (!loaded.current[next]) {
      setBusy(next);
      try {
        const res = await fetch(`${API}/api/products/cheapest-tyres?kategorie=${encodeURIComponent(next)}&limit=12`);
        const list = res.ok ? ((await res.json()).products as Record<string, unknown>[]) : [];
        if (list?.length) loaded.current[next] = list.map(cardProps) as unknown as Product[];
      } catch {
        /* handled below: the visitor keeps the current tyres */
      }
      if (wanted.current !== next) return; // another season was tapped meanwhile
      setBusy('');
    }
    if (loaded.current[next]) setShown({ category: next, products: loaded.current[next] });
    else {
      wanted.current = shown.category;
      setFailed(true);
    }
  }

  const active = busy || shown.category;
  const href = SEASONS.find(s => s.category === shown.category)?.href || '/produkte';

  return (
    <section className="custom-container pt-10 md:pt-14" aria-labelledby="guenstigste-reifen-title">
      <div className="mb-5 flex flex-col gap-4 md:mb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="guenstigste-reifen-title" className="text-[24px] font-semibold leading-[120%] text-[#16171A] md:text-[32px]">
            Günstigste {shown.category}
          </h2>
          <p className="mt-1.5 text-[15px] leading-[150%] text-[#404042] md:text-[17px]">
            Der günstigste Reifen je gängiger Größe, mit den drei günstigsten Shops.
          </p>
        </div>
        <div role="group" aria-label="Reifenart wählen" className="grid grid-cols-3 gap-1 rounded-[14px] bg-[#EEF1F8] p-1 lg:w-[460px]">
          {SEASONS.map(s => (
            <button
              key={s.category}
              type="button"
              aria-label={s.category}
              aria-pressed={active === s.category}
              onClick={() => choose(s.category)}
              className={`min-h-[44px] cursor-pointer rounded-[11px] px-1 text-[14px] font-semibold transition-colors md:text-[15px] ${
                active === s.category ? 'bg-mono-0 text-primary-100 shadow-[0_1px_4px_rgba(16,24,40,0.12)]' : 'text-[#404042] hover:text-primary-100'
              }`}
            >
              <span className="md:hidden">{s.short}</span>
              <span className="max-md:hidden">{s.category}</span>
            </button>
          ))}
        </div>
      </div>
      <QuantitySwitch className="mb-4" />
      {failed ? <p role="status" className="mb-3 text-[14px] text-[#B42318]">Diese Reifen konnten gerade nicht geladen werden. Bitte noch einmal antippen.</p> : null}
      <div aria-busy={Boolean(busy)} className={busy ? 'opacity-50 transition-opacity' : 'transition-opacity'}>
        <SsrCarousel key={shown.category} variant="products" ariaLabel={`Günstigste ${shown.category}`}>
          {shown.products.map((p, i) => (
            <ProductCard key={p._id || i} {...p} />
          ))}
        </SsrCarousel>
      </div>
      <Link href={href} className="mx-auto mt-4 block w-fit px-6 py-2 text-center font-semibold text-primary-70 underline">
        Alle {shown.category} ansehen
      </Link>
    </section>
  );
}
