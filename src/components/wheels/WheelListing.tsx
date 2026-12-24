'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, Ruler, Search, SlidersHorizontal, X, Car } from 'lucide-react';
import WheelCard from '@/components/elements/cards/WheelCard';
import CarWheelSearch, { type ChosenCar } from './CarWheelSearch';
import QuantitySwitch from '@/components/elements/QuantitySwitch';
import WheelPreview, { guessBody } from './WheelPreview';
import { wheelSizeLabel, wheelTitle, wheelPath } from '@/libs/wheels';
import Link from 'next/link';
import { formatEuro } from '@/libs/money';
import { API_BASE } from '@/libs/autoApi';
import { EMPTY_FACETS, TYPE_LABEL, toQueryString, type WheelCardData, type WheelFacets, type WheelList, type WheelQuery } from '@/libs/wheels';

const nf = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const SORTS = [
  ['offers', 'Beliebt'],
  ['price_asc', 'Preis aufsteigend'],
  ['price_desc', 'Preis absteigend'],
  ['size', 'Zoll'],
  ['newest', 'Neu'],
] as const;
const COLOR_SWATCH: Record<string, string> = {
  Schwarz: '#16171A',
  'Grau / Anthrazit': '#4B5563',
  Silber: '#C9CED6',
  'Poliert / Chrom': 'linear-gradient(135deg,#F4F5F7,#9AA3AF,#F4F5F7)',
  'Bronze / Gold': '#B08D57',
  Weiß: '#FFFFFF',
  Farbig: 'linear-gradient(135deg,#E8590C,#3A64F6)',
};

const toggle = (csv: string | undefined, v: string) => {
  const set = new Set((csv || '').split(',').filter(Boolean));
  if (set.has(v)) set.delete(v);
  else set.add(v);
  return [...set].join(',');
};
const has = (csv: string | undefined, v: string | number) => (csv || '').split(',').includes(String(v));

function Chips({ facet, csv, onToggle, fmt = String, max = 40 }: { facet: { value: string | number; count: number }[]; csv?: string; onToggle: (v: string) => void; fmt?: (v: string | number) => string; max?: number }) {
  if (!facet.length) return <p className="text-[13px] text-[#9AA0A8]">–</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {facet.slice(0, max).map(f => {
        const on = has(csv, f.value);
        return (
          <button
            key={String(f.value)}
            type="button"
            onClick={() => onToggle(String(f.value))}
            className={`rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums ${on ? 'bg-[#16171A] text-mono-0' : 'bg-[#F2F4F8] text-[#3A4050] hover:bg-[#E6E9F0]'}`}
          >
            {fmt(f.value)} <span className="font-medium opacity-60">{f.count}</span>
          </button>
        );
      })}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-[#F0F1F5] py-3.5 last:border-0">
      <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#404042]">{title}</p>
      {children}
    </div>
  );
}

export default function WheelListing({ initial, query: initialQuery }: { initial: WheelList; query: WheelQuery }) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState<WheelQuery>(initialQuery);
  const [data, setData] = useState<WheelList>(initial);
  const [extra, setExtra] = useState<WheelCardData[]>([]);
  const [loading, setLoading] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [mode, setMode] = useState<'car' | 'size'>('car');
  const [car, setCar] = useState<ChosenCar | null>(null);
  const [text, setText] = useState(initialQuery.q || '');
  const [previewWheel, setPreviewWheel] = useState<WheelCardData | null>(null);
  const previewRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  const facets: WheelFacets = data.facets || EMPTY_FACETS;

  const apply = useCallback((patch: WheelQuery) => {
    setQuery(q => {
      const next = { ...q, ...patch, page: undefined };
      for (const k of Object.keys(next) as (keyof WheelQuery)[]) if (!next[k]) delete next[k];
      return next;
    });
  }, []);

  // fetch on query change + keep the URL shareable/indexable
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const qs = toQueryString(query);
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    const ctrl = new AbortController();
    setLoading(true);
    fetch(`${API_BASE}/api/wheels?${toQueryString(query, { limit: '24' })}`, { signal: ctrl.signal })
      .then(r => (r.ok ? r.json() : null))
      .then((j: WheelList | null) => {
        if (j) {
          setData(j);
          setExtra([]);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [query, pathname, router]);

  // debounce text search
  useEffect(() => {
    const t = window.setTimeout(() => {
      if ((query.q || '') !== text.trim()) apply({ q: text.trim() || undefined });
    }, 350);
    return () => window.clearTimeout(t);
  }, [text, query.q, apply]);

  const shown = [...data.wheels, ...extra];
  const pw = previewWheel || shown.find(w => w.image) || null;
  const showOnCar = (w: WheelCardData) => {
    setPreviewWheel(w);
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const canMore = shown.length < data.total;
  async function loadMore() {
    setMoreLoading(true);
    try {
      const page = Math.floor(shown.length / 24) + 1;
      const r = await fetch(`${API_BASE}/api/wheels?${toQueryString(query, { limit: '24', page: String(page), facets: '0' })}`);
      const j = (await r.json()) as WheelList;
      setExtra(e => [...e, ...j.wheels]);
    } catch {
      /* ignore */
    } finally {
      setMoreLoading(false);
    }
  }

  const chooseCar = (c: ChosenCar | null) => {
    setCar(c);
    apply({ diameter: c ? c.diameters.join(',') : undefined });
  };

  const active = useMemo(() => {
    const out: { label: string; clear: WheelQuery }[] = [];
    const each = (k: keyof WheelQuery, fmt: (v: string) => string) =>
      (query[k] || '').split(',').filter(Boolean).forEach(v => out.push({ label: fmt(v), clear: { [k]: toggle(query[k], v) || undefined } }));
    each('diameter', v => `${v} Zoll`);
    each('width', v => `${nf(Number(v))}J`);
    each('pcd', v => `LK ${v}`);
    each('brand', v => v);
    each('color', v => v);
    each('type', v => TYPE_LABEL[v as keyof typeof TYPE_LABEL] || v);
    if (query.et_min || query.et_max) out.push({ label: `ET ${query.et_min || '…'}–${query.et_max || '…'}`, clear: { et_min: undefined, et_max: undefined } });
    if (query.price_max) out.push({ label: `bis ${query.price_max} €`, clear: { price_max: undefined } });
    if (query.in_stock) out.push({ label: 'nur lieferbar', clear: { in_stock: undefined } });
    return out;
  }, [query]);

  const filters = (
    <div>
      <Group title="Zoll">
        <Chips facet={facets.diameter} csv={query.diameter} onToggle={v => apply({ diameter: toggle(query.diameter, v) })} fmt={v => `${v}″`} />
      </Group>
      <Group title="Felgenbreite">
        <Chips facet={facets.width} csv={query.width} onToggle={v => apply({ width: toggle(query.width, v) })} fmt={v => `${nf(Number(v))}J`} />
      </Group>
      <Group title="Lochkreis (LK)">
        <Chips facet={facets.pcd} csv={query.pcd} onToggle={v => apply({ pcd: toggle(query.pcd, v) })} max={16} />
      </Group>
      <Group title="Einpresstiefe (ET)">
        <div className="flex items-center gap-2">
          {(['et_min', 'et_max'] as const).map((k, i) => (
            <label key={k} className="flex-1">
              <span className="sr-only">{i ? 'ET bis' : 'ET ab'}</span>
              <input
                inputMode="numeric"
                placeholder={i ? `bis ${facets.et.max ?? ''}` : `ab ${facets.et.min ?? ''}`}
                defaultValue={query[k] || ''}
                onBlur={e => apply({ [k]: e.target.value.replace(/[^\d-]/g, '') || undefined })}
                className="w-full rounded-[10px] border border-[#E1E5EE] px-3 py-2 text-[14px] tabular-nums focus:border-primary-100 focus:outline-none"
              />
            </label>
          ))}
        </div>
      </Group>
      <Group title="Farbe">
        <div className="flex flex-wrap gap-1.5">
          {facets.color.map(f => {
            const on = has(query.color, f.value);
            return (
              <button
                key={String(f.value)}
                type="button"
                onClick={() => apply({ color: toggle(query.color, String(f.value)) })}
                className={`inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[13px] font-semibold ${on ? 'bg-[#16171A] text-mono-0' : 'bg-[#F2F4F8] text-[#3A4050]'}`}
              >
                <span className="h-5 w-5 rounded-full border border-black/10" style={{ background: COLOR_SWATCH[String(f.value)] || '#ccc' }} />
                {String(f.value)} <span className="font-medium opacity-60">{f.count}</span>
              </button>
            );
          })}
        </div>
      </Group>
      <Group title="Marke">
        <Chips facet={facets.brand} csv={query.brand} onToggle={v => apply({ brand: toggle(query.brand, v) })} max={24} />
      </Group>
      <Group title="Art">
        <Chips facet={facets.type} csv={query.type} onToggle={v => apply({ type: toggle(query.type, v) })} fmt={v => TYPE_LABEL[v as keyof typeof TYPE_LABEL] || String(v)} />
      </Group>
      <Group title="Preis pro Felge">
        <div className="flex flex-wrap gap-1.5">
          {[100, 150, 200, 300, 500].map(p => (
            <button
              key={p}
              type="button"
              onClick={() => apply({ price_max: query.price_max === String(p) ? undefined : String(p) })}
              className={`rounded-full px-2.5 py-1 text-[13px] font-semibold ${query.price_max === String(p) ? 'bg-[#16171A] text-mono-0' : 'bg-[#F2F4F8] text-[#3A4050]'}`}
            >
              bis {p} €
            </button>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 text-[14px] text-[#16171A]">
          <input type="checkbox" checked={query.in_stock === '1'} onChange={e => apply({ in_stock: e.target.checked ? '1' : undefined })} className="h-4 w-4 accent-[#3A64F6]" />
          Nur lieferbare Felgen
        </label>
      </Group>
    </div>
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* hero search */}
      <section className="overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#12182B_0%,#1E3A8A_55%,#3A64F6_100%)] p-4 text-mono-0 md:p-7">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#B8C7FF]">Felgen-Preisvergleich</p>
            <h1 className="mt-2 text-[28px] font-semibold leading-tight !text-mono-0 md:text-[38px]">Alufelgen &amp; Kompletträder günstig finden</h1>
            <p className="mt-3 max-w-xl text-[15px] leading-[160%] !text-white/80">
              Suchen Sie nach Auto oder Felgengröße und vergleichen Sie Preise mehrerer Shops. Bitte immer Lochkreis, Mittenloch und Freigabe
              (ABE/Gutachten) für Ihr Fahrzeug prüfen.
            </p>
          </div>
          <div className="rounded-[18px] bg-white/10 p-3 ring-1 ring-white/15 md:p-4">
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-full bg-black/25 p-1 text-[14px]">
              {([
                ['car', 'Nach Auto', <Car key="c" size={16} />],
                ['size', 'Nach Größe', <Ruler key="r" size={16} />],
              ] as const).map(([id, label, icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 font-semibold ${mode === id ? 'bg-mono-0 text-[#16171A]' : 'text-mono-0'}`}
                >
                  {icon} {label}
                </button>
              ))}
            </div>
            {mode === 'car' ? (
              <CarWheelSearch value={car} onChange={chooseCar} />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {([
                  ['diameter', 'Zoll', facets.diameter, (v: string | number) => `${v}″`],
                  ['width', 'Breite', facets.width, (v: string | number) => `${nf(Number(v))}J`],
                  ['pcd', 'Lochkreis', facets.pcd, String],
                ] as const).map(([k, label, f, fmt]) => (
                  <label key={k} className={k === 'pcd' ? 'col-span-2' : ''}>
                    <span className="sr-only">{label}</span>
                    <select
                      value={(query[k] || '').split(',')[0] || ''}
                      onChange={e => apply({ [k]: e.target.value || undefined })}
                      className="w-full appearance-none rounded-[12px] border border-white/25 bg-white/15 px-3.5 py-3 text-[15px] font-semibold text-mono-0 focus:border-white focus:outline-none [&>option]:text-[#16171A]"
                    >
                      <option value="">{label}</option>
                      {f.map(o => (
                        <option key={String(o.value)} value={String(o.value)}>
                          {fmt(o.value)} ({o.count})
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                <label className="col-span-2 relative">
                  <span className="sr-only">Marke oder Modell suchen</span>
                  <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/70" />
                  <input
                    value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder="Marke oder Design, z. B. Borbet Y"
                    className="w-full rounded-[12px] border border-white/25 bg-white/15 py-3 pl-10 pr-3 text-[15px] text-mono-0 placeholder:text-white/60 focus:border-white focus:outline-none"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* live preview */}
      {pw ? (
        <section ref={previewRef} className="scroll-mt-24 rounded-[22px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-6">
          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-center">
            <WheelPreview
              key={pw._id}
              image={pw.image}
              rimInch={pw.diameter}
              title={wheelTitle(pw)}
              carLabel={car ? `${car.make} ${car.model}` : undefined}
              defaultBody={car ? guessBody(car.model) : undefined}
              compact
            />
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-primary-100">Live-Vorschau</p>
              <h2 className="mt-1 text-[22px] font-semibold leading-tight text-[#16171A]">{wheelTitle(pw)}</h2>
              <p className="mt-1 text-[14px] text-[#404042]">
                {wheelSizeLabel(pw)}″{pw.et !== undefined ? ` · ET${pw.et}` : ''}{pw.pcdLabel ? ` · LK ${pw.pcdLabel}` : ''}{pw.color ? ` · ${pw.color}` : ''}
              </p>
              <p className="mt-3 text-[14px] text-[#404042]">
                ab <b className="text-[22px] text-[#16171A]">{formatEuro(pw.minPrice)}</b> pro Felge · {pw.offerCount} {pw.offerCount === 1 ? 'Angebot' : 'Angebote'}
              </p>
              <Link href={wheelPath(pw)} className="mt-4 inline-flex w-full items-center justify-center rounded-[12px] bg-primary-100 px-5 py-3 text-[15px] font-semibold !text-mono-0 sm:w-auto">
                Details &amp; Preise vergleichen
              </Link>
              <p className="mt-3 text-[12.5px] text-[#6B6E76]">Tipp: Bei jeder Felge „Am Auto ansehen“ antippen. Karosserie und Lackfarbe können Sie oben wählen.</p>
            </div>
          </div>
        </section>
      ) : null}

      <QuantitySwitch unit="Felgen" className="-mb-3" />
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-[14px] text-[#404042]">
          <b className="tabular-nums">{data.total.toLocaleString('de-DE')}</b> {data.total === 1 ? 'Felge' : 'Felgen'}
          {loading ? <Loader2 size={14} className="ml-2 inline animate-spin" /> : null}
        </p>
        <button type="button" onClick={() => setSheet(true)} className="inline-flex items-center gap-1.5 rounded-full bg-[#16171A] px-3.5 py-2 text-[14px] font-semibold text-mono-0 lg:hidden">
          <SlidersHorizontal size={15} /> Filter{active.length ? ` (${active.length})` : ''}
        </button>
        <label>
          <span className="sr-only">Sortierung</span>
          <select
            value={query.sort || 'offers'}
            onChange={e => apply({ sort: e.target.value === 'offers' ? undefined : e.target.value })}
            className="rounded-full border border-[#E1E5EE] bg-mono-0 px-3.5 py-2 text-[14px] font-semibold"
          >
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      {active.length ? (
        <div className="-mt-3 flex flex-wrap gap-1.5">
          {active.map(a => (
            <button key={a.label} type="button" onClick={() => apply(a.clear)} className="inline-flex items-center gap-1 rounded-full bg-[#EEF3FF] px-2.5 py-1 text-[13px] font-semibold text-primary-100">
              {a.label} <X size={13} />
            </button>
          ))}
          <button type="button" onClick={() => { setQuery({}); setText(''); setCar(null); }} className="px-2 py-1 text-[13px] font-semibold text-[#6B6E76] underline">
            Alle löschen
          </button>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden self-start rounded-[18px] border border-[#E9ECF3] bg-mono-0 px-4 py-1 lg:block">{filters}</aside>

        <div className="min-w-0">
          {!shown.length && !loading ? (
            <div className="rounded-[18px] border border-dashed border-[#D5DAE5] bg-mono-0 px-6 py-12 text-center">
              <p className="text-[18px] font-semibold text-[#16171A]">{data.total === 0 && !active.length ? 'Der Felgen-Preisvergleich startet in Kürze.' : 'Keine Felgen für diese Auswahl.'}</p>
              <p className="mt-2 text-[14px] text-[#6B6E76]">{active.length ? 'Entfernen Sie einen Filter oder wählen Sie eine andere Größe.' : 'Wir binden gerade die Felgen-Angebote unserer Partnershops an.'}</p>
            </div>
          ) : (
            <ul className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
              {shown.map(w => (
                <li key={w._id}>
                  <WheelCard wheel={w} from="felgen-liste" onPreview={showOnCar} />
                </li>
              ))}
            </ul>
          )}
          {canMore ? (
            <button
              type="button"
              onClick={loadMore}
              disabled={moreLoading}
              className="mx-auto mt-6 flex items-center gap-2 rounded-full border border-[#D5DAE5] bg-mono-0 px-6 py-3 text-[15px] font-semibold text-[#16171A] disabled:opacity-60"
            >
              {moreLoading ? <Loader2 size={16} className="animate-spin" /> : null} Weitere Felgen laden ({(data.total - shown.length).toLocaleString('de-DE')})
            </button>
          ) : null}
        </div>
      </div>

      {/* mobile filter sheet */}
      {sheet ? (
        <div className="fixed inset-0 z-[1000] flex flex-col bg-mono-0 lg:hidden" role="dialog" aria-modal="true" aria-label="Filter">
          <div className="flex items-center justify-between border-b border-[#EEF0F4] px-4 py-3">
            <p className="text-[17px] font-semibold">Filter</p>
            <button type="button" onClick={() => setSheet(false)} aria-label="Schließen" className="rounded-full p-2 hover:bg-[#F2F4F8]">
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-4">{filters}</div>
          <div className="border-t border-[#EEF0F4] p-3">
            <button type="button" onClick={() => setSheet(false)} className="w-full rounded-[12px] bg-primary-100 py-3 text-[15px] font-semibold text-mono-0">
              {data.total.toLocaleString('de-DE')} Felgen anzeigen
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
