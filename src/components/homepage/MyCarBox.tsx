'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, Car } from 'lucide-react';
import VehicleSizePicker from '@/components/elements/search/VehicleSizePicker';
import { API_BASE } from '@/libs/autoApi';
import { formatEuro } from '@/libs/money';
import { changes, forgetMyCar, readMyCar, rememberPrices, seasonCalendar, type Memory, type MyCar } from '@/libs/myCar';
import { longDate } from '@/libs/priceIndex';
import { berlinToday } from '@/libs/priceTrend';
import { normSize } from '@/libs/rimTyres';
import { currentTyreSeason } from '@/libs/season';

type Row = { slug: string; name: string; price: number; shops: number };
const SEASONS = ['Winterreifen', 'Sommerreifen', 'Ganzjahresreifen'] as const;
type Season = (typeof SEASONS)[number];
const BTN = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold';

/**
 * "Mein Auto": the visitor chooses the car once, later visits show the tyres in that size
 * and what became cheaper. Everything stays on this device, no account.
 */
export default function MyCarBox() {
  const [car, setCar] = useState<MyCar | null>(null);
  const [open, setOpen] = useState(false);
  const [season, setSeason] = useState<Season>('Winterreifen');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [memory, setMemory] = useState<Memory | null>(null);
  const [failed, setFailed] = useState(false);
  const own = useRef<string>('');

  useEffect(() => {
    const saved = readMyCar();
    if (saved && normSize(saved.size || '')) setCar(saved);
    setSeason(currentTyreSeason());
    own.current = currentTyreSeason();
  }, []);

  const size = normSize(car?.size || '');
  useEffect(() => {
    if (!size) return;
    const [width, height, diameter] = size.match(/\d+/g) as string[];
    const ctrl = new AbortController();
    setRows(null);
    setFailed(false);
    const q = new URLSearchParams({ kategorie: season, width, height, diameter, sortField: 'cheapest_offer', sortOrder: 'asc', limit: '5' });
    fetch(`${API_BASE}/api/products/product-lists?${q}`, { signal: ctrl.signal })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { products?: Record<string, unknown>[] }) => {
        const list = (j.products || [])
          .map(p => ({ slug: String(p.slug || ''), name: [p.brand_name, String(p.product_name || '').replace(/^\s*\d{3}\/\d{2}\s*Z?R\s*\d{2}\s*/i, '')].filter(Boolean).join(' '), price: Number(p.cheapest_offer) || 0, shops: Number(p.total_offers) || 0 }))
          .filter(p => p.slug && p.price > 0);
        setRows(list);
        // only the season of the first view is remembered, so switching tabs does not lose the comparison
        if (season === own.current) setMemory(rememberPrices(`${size}|${season}`, berlinToday(), Object.fromEntries(list.map(p => [p.slug, p.price]))));
      })
      .catch(() => { if (!ctrl.signal.aborted) setFailed(true); });
    return () => ctrl.abort();
  }, [size, season]);

  const diff = memory && memory.key === `${size}|${season}` ? changes(memory) : {};
  const cheaper = Object.values(diff).filter(d => d < 0).length;
  const sizeSlug = size.replace(/(\d+)\/(\d+) R(\d+)/, '$1-$2-r$3');
  const allHref = `/reifen/${sizeSlug}/${season.toLowerCase()}`;

  const calendar = () => {
    if (!car) return;
    const base = `https://www.reifexa.de/reifen/${sizeSlug}`;
    const url = URL.createObjectURL(new Blob([seasonCalendar({ ...car, size }, { winter: `${base}/winterreifen`, summer: `${base}/sommerreifen` }, new Date())], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reifenwechsel.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  if (!car) {
    return (
      <section aria-labelledby="mein-auto-title" className="custom-container relative z-[1] pt-8 md:pt-10">
        <div className="rounded-[20px] border border-[#C9D6FC] bg-[#EEF3FF] p-5 md:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 id="mein-auto-title" className="flex items-center gap-2 text-[20px] font-semibold text-[#16171A] md:text-[24px]"><Car size={22} className="shrink-0 text-primary-100" /> Mein Auto merken</h2>
              <p className="mt-1 !text-[15px] !leading-[150%] text-[#404042]">Einmal wählen. Beim nächsten Besuch sehen Sie sofort, welche Reifen günstiger geworden sind.</p>
            </div>
            {open ? null : <button type="button" onClick={() => setOpen(true)} className={`${BTN} shrink-0 bg-primary-100 !text-white hover:opacity-90`}>Auto wählen</button>}
          </div>
          {open ? (
            <div className="mt-4 max-w-[560px] rounded-[14px] bg-white p-4">
              <VehicleSizePicker selectedSize="" onSize={() => setTimeout(() => { setCar(readMyCar()); setOpen(false); }, 0)} />
              <p className="mt-3 !text-[13px] text-[#5A5B61]">Ihr Auto wird nur auf diesem Gerät gespeichert. Ein Konto brauchen Sie nicht.</p>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="mein-auto-title" className="custom-container relative z-[1] pt-8 md:pt-10">
      <div className="rounded-[20px] border border-[#C9D6FC] bg-[#F6F8FF] p-4 md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 id="mein-auto-title" className="flex items-center gap-2 text-[20px] font-semibold text-[#16171A] md:text-[24px]"><Car size={22} className="shrink-0 text-primary-100" /> {car.make} {car.model}</h2>
            <p className="mt-0.5 !text-[15px] text-[#404042]">Reifengröße {size}{car.year ? `, Baujahr ${car.year}` : ''}</p>
          </div>
          <div role="group" aria-label="Reifenart" className="grid grid-cols-3 gap-1 rounded-[12px] bg-[#E6ECFB] p-1">
            {SEASONS.map(s => (
              <button key={s} type="button" aria-pressed={season === s} onClick={() => setSeason(s)} className={`min-h-10 cursor-pointer rounded-[9px] px-3 text-[14px] font-semibold ${season === s ? 'bg-white text-primary-100 shadow-[0_1px_3px_rgba(16,24,40,0.14)]' : 'text-[#404042]'}`}>
                {s.replace('reifen', '').replace('Ganzjahres', 'Ganzjahr')}
              </button>
            ))}
          </div>
        </div>

        {memory?.base && memory.key === `${size}|${season}` && rows?.length ? (
          <p className={`mt-4 rounded-[12px] px-4 py-3 !text-[15px] font-semibold ${cheaper ? 'bg-[#E3F4E8] text-[#1F7A3A]' : 'bg-white text-[#404042]'}`}>
            {cheaper ? `${cheaper === 1 ? 'Ein Reifen ist' : `${cheaper} Reifen sind`} günstiger als bei Ihrem Besuch am ${longDate(memory.base.day)}.` : `Seit Ihrem Besuch am ${longDate(memory.base.day)} ist kein Reifen günstiger geworden.`}
          </p>
        ) : null}

        <div className="mt-3 min-h-[60px]" aria-live="polite">
          {failed ? <p className="!text-[15px] text-[#B42318]">Die Preise konnten gerade nicht geladen werden. Bitte die Seite neu laden.</p>
            : !rows ? <p className="!text-[15px] text-[#5A5B61]">Preise werden geladen …</p>
            : !rows.length ? <p className="!text-[15px] text-[#404042]">In {size} haben wir gerade keine {season}.</p>
            : (
              <ul className="divide-y divide-[#E3E8F5]">
                {rows.map(r => (
                  <li key={r.slug}>
                    <Link href={`/produkte/${r.slug}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-primary-100">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-medium leading-[135%] text-[#16171A] [overflow-wrap:anywhere]">{r.name}</span>
                        {r.shops ? <span className="block text-[13px] text-[#5A5B61]">{r.shops} {r.shops === 1 ? 'Shop' : 'Shops'}</span> : null}
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[16px] font-bold tabular-nums text-[#16171A]">{formatEuro(r.price)}</span>
                        {diff[r.slug] ? <span className={`block text-[13px] font-semibold tabular-nums ${diff[r.slug] < 0 ? 'text-[#1F7A3A]' : 'text-[#B4400A]'}`}>{diff[r.slug] < 0 ? '−' : '+'}{formatEuro(Math.abs(diff[r.slug]))}</span> : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 max-sm:flex-col max-sm:items-stretch">
          <Link href={allHref} className={`${BTN} bg-primary-100 !text-white hover:opacity-90`}>Alle {season} in {size}</Link>
          <button type="button" onClick={calendar} className={`${BTN} border border-[#C9D6FC] bg-white !text-primary-100 hover:bg-[#F5F7FB]`}><CalendarPlus size={17} /> Reifenwechsel in den Kalender</button>
          <button type="button" onClick={() => { forgetMyCar(); setCar(null); setMemory(null); setRows(null); setOpen(true); }} className="min-h-11 cursor-pointer px-3 text-[14px] font-semibold text-[#5A5B61] underline">Auto ändern</button>
        </div>
        <p className="mt-2 !text-[13px] text-[#5A5B61]">Nur auf diesem Gerät gespeichert. Bitte die Reifengröße im Fahrzeugschein prüfen.</p>
      </div>
    </section>
  );
}
