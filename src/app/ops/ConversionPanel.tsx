'use client';

import { useEffect, useState } from 'react';

type Row = { clicks: number; sales?: number; rate?: number };
export type ConversionData = {
  days: number;
  clicks: number;
  uniqueVisitors: number;
  clicksPerVisitor: number;
  suspectClicks?: number;
  dachClicks: number;
  dachShare: number;
  sales: number;
  approved: number;
  declined: number;
  commission: number;
  rateVsClicks: number;
  rateVsVisitors: number;
  byCountry: { country: string; clicks: number }[];
  byDevice: (Row & { device: string; share: number })[];
  bySource: (Row & { source: string })[];
  vendors: (Row & { vendor: string; merchantId: string; nonAwinClicks: number; declined: number; commission: number; flag: string })[];
  salesWithoutClicks: { merchantId: string; vendor: string; sales: number }[];
};

const num = (n?: number) => new Intl.NumberFormat('de-DE').format(Number(n) || 0);
const eur = (n?: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);

const FLAG: Record<string, { text: string; cls: string }> = {
  no_sales: { text: '20+ clicks, 0 sales — check programme status / landing page / price', cls: 'bg-[#FEF3F2] text-[#B42318]' },
  untracked_links: { text: 'some clicks had no AWIN publisher id — not paid', cls: 'bg-[#FFFAEB] text-[#B54708]' },
};

/** "Why do clicks not become sales?" — /api/ops/conversion */
export default function ConversionPanel({ call }: { call: (path: string, init?: RequestInit) => Promise<Response> }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<ConversionData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    call(`/conversion?days=${days}`)
      .then(async r => {
        if (!alive) return;
        if (!r.ok) {
          setError(r.status === 404 ? 'Backend not deployed yet (needs /api/ops/conversion).' : `Error ${r.status}`);
          return;
        }
        setError('');
        setData(await r.json());
      })
      .catch(e => alive && setError(e instanceof Error ? e.message : 'Could not load.'));
    return () => {
      alive = false;
    };
  }, [call, days]);

  return (
    <article className="mt-4 rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Clicks → sales funnel</h2>
          <p className="mt-1 text-xs text-[#6B7080]">
            Where vendor clicks fail to become AWIN sales. Sales count by purchase date; late uploads arrive via the daily 30-day sweep.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl bg-[#F2F4F8] p-1 text-sm">
          {[7, 30, 90].map(d => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-lg px-3 py-1 font-semibold ${days === d ? 'bg-white shadow-sm' : 'text-[#5C6370]'}`}
            >
              {d} d
            </button>
          ))}
        </div>
      </div>

      {error ? <p className="mt-4 text-sm text-[#B42318]">{error}</p> : null}
      {!data && !error ? <div className="mt-4 h-24 animate-pulse rounded-2xl bg-[#F2F4F8]" /> : null}

      {data ? (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Vendor clicks" value={num(data.clicks)} hint={`${num(data.uniqueVisitors)} unique visitors · ${data.clicksPerVisitor} clicks each${data.suspectClicks ? ` · ${num(data.suspectClicks)} bot-burst clicks not counted` : ''}`} />
            <Stat label="From DE / AT / CH" value={`${data.dachShare} %`} hint={`${num(data.clicks - data.dachClicks)} clicks from other countries (incl. own tests) can't convert`} warn={data.dachShare < 85} />
            <Stat label="Sales" value={num(data.sales)} hint={`${num(data.approved)} approved · ${num(data.declined)} declined · ${eur(data.commission)}`} />
            <Stat label="Conversion" value={`${data.rateVsVisitors} %`} hint={`per visitor · ${data.rateVsClicks} % per click`} />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Per shop</h3>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-[#6B7080]">
                    <tr>
                      <th className="py-1 pr-2 font-medium">Shop</th>
                      <th className="py-1 pr-2 text-right font-medium">Clicks</th>
                      <th className="py-1 pr-2 text-right font-medium">Sales</th>
                      <th className="py-1 text-right font-medium">Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.vendors.map(v => (
                      <tr key={v.merchantId || v.vendor} className="border-t border-[#F0F1F5] align-top">
                        <td className="py-1.5 pr-2">
                          {v.vendor}
                          {v.flag && FLAG[v.flag] ? (
                            <span className={`mt-1 block w-fit rounded-md px-1.5 py-0.5 text-[11px] ${FLAG[v.flag].cls}`}>{FLAG[v.flag].text}</span>
                          ) : null}
                        </td>
                        <td className="py-1.5 pr-2 text-right tabular-nums">{num(v.clicks)}</td>
                        <td className="py-1.5 pr-2 text-right tabular-nums">{num(v.sales)}</td>
                        <td className="py-1.5 text-right tabular-nums">{v.rate} %</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.salesWithoutClicks.length ? (
                <p className="mt-2 text-xs text-[#6B7080]">
                  Sales without a logged click in this window:{' '}
                  {data.salesWithoutClicks.map(s => `${s.vendor} (${s.sales})`).join(', ')}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-5">
              <div>
                <h3 className="text-sm font-semibold">Per page / tool</h3>
                <ul className="mt-2 flex flex-col gap-1 text-sm">
                  {data.bySource.map(s => (
                    <li key={s.source} className="flex justify-between gap-2 border-t border-[#F0F1F5] py-1">
                      <span>{s.source}</span>
                      <span className="tabular-nums text-[#5C6370]">
                        {num(s.clicks)} clicks · {num(s.sales)} sales · {s.rate} %
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold">Device</h3>
                <p className="mt-1 text-sm text-[#5C6370]">
                  {data.byDevice.map(d => `${d.device} ${d.share} %`).join(' · ')}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold">Country</h3>
                <p className="mt-1 text-sm text-[#5C6370]">
                  {data.byCountry.map(c => `${c.country} ${num(c.clicks)}`).join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </article>
  );
}

function Stat({ label, value, hint, warn }: { label: string; value: string; hint?: string; warn?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${warn ? 'bg-[#FFFAEB]' : 'bg-[#F7F8FB]'}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7080]">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[#6B7080]">{hint}</p> : null}
    </div>
  );
}
