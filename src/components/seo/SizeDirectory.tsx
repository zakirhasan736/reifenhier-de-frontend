'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

export type DirectorySize = {
  width: string;
  height: string;
  diameter: string;
  minPrice: number;
  count: number;
  /** car models in the vehicle database using this size (0 = unknown) */
  models: number;
};

type Sort = 'pop' | 'size' | 'price';

const nf = (n: number, d = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const label = (s: DirectorySize) => `${s.width}/${s.height} R${s.diameter}`;
const path = (s: DirectorySize) => `/reifen/${s.width}-${s.height}-r${s.diameter}`;
/** The two most common rim sizes open by default (links in closed sections stay in the HTML). */
const OPEN_BY_DEFAULT = new Set(['16', '17']);

/** "205/55 R16", "205 55 16", "205-55-r16", "R17", "17 Zoll", "225", "225/45" */
function parseQuery(q: string) {
  const t = q.toLowerCase().replace(',', '.').trim();
  if (!t) return null;
  const rimOnly = /^(?:r\s*)?(\d{2})(?:\s*zoll|")?$/.exec(t);
  if (rimOnly && Number(rimOnly[1]) <= 24) return { diameter: rimOnly[1] };
  const nums = t.match(/\d+/g) || [];
  const out: { width?: string; height?: string; diameter?: string } = {};
  for (const n of nums) {
    if (!out.width && n.length === 3) out.width = n;
    else if (out.width && !out.height && n.length === 2) out.height = n;
    else if (out.height && !out.diameter && n.length === 2) out.diameter = n;
  }
  return out.width || out.diameter ? out : { none: true as const };
}

function tier(models: number, max: number) {
  if (!models || !max) return 0;
  const r = models / max;
  return r >= 0.35 ? 3 : r >= 0.12 ? 2 : r >= 0.03 ? 1 : 0;
}
const TIER_CLS = [
  'bg-mono-0 border-[#E4E5EA]',
  'bg-[#F3F6FF] border-[#DCE4FD]',
  'bg-[#E4EBFF] border-[#C9D6FC]',
  'bg-[#D3DFFF] border-[#AFC3FA]',
];

export default function SizeDirectory({ sizes }: { sizes: DirectorySize[] }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('pop');
  const hasModels = sizes.some(s => s.models > 0);
  const maxModels = Math.max(0, ...sizes.map(s => s.models));
  const parsed = parseQuery(query);

  const filtered = useMemo(() => {
    if (!parsed) return sizes;
    if ('none' in parsed) return [];
    return sizes.filter(
      s =>
        (!parsed.width || s.width.startsWith(parsed.width)) &&
        (!parsed.height || s.height === parsed.height) &&
        (!parsed.diameter || s.diameter === parsed.diameter),
    );
  }, [sizes, parsed]);

  const groups = useMemo(() => {
    const by = new Map<string, DirectorySize[]>();
    for (const s of filtered) {
      if (!by.has(s.diameter)) by.set(s.diameter, []);
      by.get(s.diameter)!.push(s);
    }
    const cmp = (a: DirectorySize, b: DirectorySize) =>
      sort === 'price'
        ? a.minPrice - b.minPrice
        : sort === 'pop' && hasModels
          ? b.models - a.models || b.count - a.count
          : Number(a.width) - Number(b.width) || Number(a.height) - Number(b.height);
    return [...by.entries()]
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([diameter, list]) => ({
        diameter,
        list: [...list].sort(cmp),
        from: Math.min(...list.map(s => s.minPrice).filter(p => p > 0)),
      }));
  }, [filtered, sort, hasModels]);

  const popular = useMemo(
    () =>
      [...sizes]
        .sort((a, b) => (hasModels ? b.models - a.models : 0) || b.count - a.count)
        .slice(0, 12),
    [sizes, hasModels],
  );

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* search + sort */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Reifengröße suchen</span>
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B6E76]" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            inputMode="search"
            placeholder="Größe suchen, z. B. 205/55 R16, R17 oder 225"
            className="w-full rounded-[14px] border border-[#E1E5EE] bg-mono-0 py-3 pl-10 pr-10 text-[15px] text-[#16171A] focus:border-primary-100 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Suche leeren"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6B6E76] hover:bg-[#F2F4F8]"
            >
              <X size={16} />
            </button>
          ) : null}
        </label>
        <div className="flex gap-1 self-start rounded-full bg-[#F2F4F8] p-1 text-[13px] sm:self-auto">
          {(
            [
              ['pop', hasModels ? 'Häufigste' : 'Meiste Angebote'],
              ['size', 'Größe'],
              ['price', 'Preis'],
            ] as const
          ).map(([id, text]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSort(id)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 font-semibold ${sort === id ? 'bg-mono-0 shadow-sm' : 'text-[#5C6370]'}`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      {/* most common */}
      {!query && popular.length ? (
        <section className="rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-5">
          <h2 className="text-[18px] font-semibold text-[#16171A] md:text-[20px]">
            {hasModels ? 'Die häufigsten Reifengrößen' : 'Beliebte Reifengrößen'}
          </h2>
          <p className="mt-1 text-[13px] text-[#6B6E76]">
            {hasModels ? 'Nach Anzahl der Automodelle in unserer Fahrzeugdatenbank, die ab Werk diese Größe fahren.' : 'Nach Anzahl der Angebote im Preisvergleich.'}
          </p>
          <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {popular.map((s, i) => (
              <li key={path(s)}>
                <Link
                  href={path(s)}
                  className="flex h-full flex-col rounded-[12px] border border-[#E4E5EA] bg-[#F7F8FB] px-3 py-2.5 hover:border-primary-100"
                >
                  <span className="text-[11px] font-semibold text-[#6B6E76]">#{i + 1}</span>
                  <span className="text-[15px] font-semibold tabular-nums text-[#16171A]">{label(s)}</span>
                  <span className="text-[12px] tabular-nums text-[#404042]">
                    ab <b className="text-primary-100">{nf(s.minPrice, 2)} €</b>
                  </span>
                  {s.models ? <span className="text-[11.5px] tabular-nums text-[#6B6E76]">{nf(s.models)} Automodelle</span> : null}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* legend + counts */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#404042]">
        <p>
          <b className="tabular-nums">{nf(filtered.length)}</b> {filtered.length === 1 ? 'Größe' : 'Größen'} in{' '}
          <b className="tabular-nums">{groups.length}</b> Felgengrößen
          {query ? ` für „${query}“` : ''}
        </p>
        {hasModels ? (
          <p className="flex items-center gap-1.5 text-[12px] text-[#6B6E76]">
            seltener
            {TIER_CLS.map((c, i) => (
              <span key={i} className={`h-3 w-5 rounded border ${c}`} />
            ))}
            häufiger
          </p>
        ) : null}
      </div>

      {!filtered.length ? (
        <p className="rounded-[16px] bg-[#F7F8FB] px-4 py-8 text-center text-[15px] text-[#404042]">
          Keine passende Größe im Preisvergleich. Tippen Sie z. B. <b>205/55 R16</b>, <b>R17</b> oder nur die Breite <b>225</b>.
        </p>
      ) : null}

      {/* accordion by rim */}
      <div className="flex flex-col gap-2">
        {groups.map(g => (
          <details
            key={g.diameter}
            open={Boolean(query) || OPEN_BY_DEFAULT.has(g.diameter)}
            className="group rounded-[16px] border border-[#E9ECF3] bg-mono-0"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 md:px-5 [&::-webkit-details-marker]:hidden">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-[18px] font-semibold text-[#16171A]">R{g.diameter}</span>
                <span className="text-[13px] text-[#6B6E76]">
                  {g.diameter} Zoll · {nf(g.list.length)} {g.list.length === 1 ? 'Größe' : 'Größen'}
                  {Number.isFinite(g.from) ? ` · ab ${nf(g.from, 2)} €` : ''}
                </span>
              </span>
              <ChevronDown size={18} className="shrink-0 text-[#6B6E76] transition-transform group-open:rotate-180" />
            </summary>
            <ul className="grid grid-cols-2 gap-1.5 px-3 pb-4 sm:grid-cols-3 md:grid-cols-4 md:px-5 lg:grid-cols-6">
              {g.list.map(s => (
                <li key={path(s)}>
                  <Link
                    href={path(s)}
                    className={`flex h-full flex-col rounded-[10px] border px-2.5 py-2 transition-colors hover:border-primary-100 ${TIER_CLS[tier(s.models, maxModels)]}`}
                  >
                    <span className="text-[14px] font-semibold tabular-nums text-[#16171A]">{label(s)}</span>
                    <span className="text-[12px] tabular-nums text-[#404042]">
                      ab {nf(s.minPrice, 2)} € · {nf(s.count)} Reifen
                    </span>
                    {s.models ? (
                      <span className="text-[11px] tabular-nums text-[#5C6370]">
                        passt auf {nf(s.models)} {s.models === 1 ? 'Modell' : 'Modelle'}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}
