'use client';

import { useEffect, useState } from 'react';

type Day = { day: string; ourClicks: number; botClicks: number; noJsClicks: number; humanClicks: number; awinClicks: number | null; awinSales: number | null };
type Shop = { merchantId: string; vendor: string; ourClicks: number; humanClicks: number; awinClicks: number; awinSales: number };
type Data = {
  configured: boolean;
  awinError: string;
  totals: { ourClicks: number; botClicks: number; humanClicks: number; awinClicks: number | null; awinSales: number | null };
  days: Day[];
  shops: Shop[];
};

const num = (n?: number | null) => (n === null || n === undefined ? '–' : new Intl.NumberFormat('de-DE').format(n));
const dayLabel = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;

/** "Ops says 180 clicks, AWIN says 4" — both numbers side by side (/api/ops/awin-compare) */
export default function AwinComparePanel({ call }: { call: (path: string, init?: RequestInit) => Promise<Response> }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    call('/awin-compare?days=7')
      .then(async r => {
        if (!alive) return;
        if (!r.ok) {
          setError(r.status === 404 ? 'Backend not deployed yet (needs /api/ops/awin-compare).' : `Error ${r.status}`);
          return;
        }
        setError('');
        setData(await r.json());
      })
      .catch(e => alive && setError(e instanceof Error ? e.message : 'Could not load.'));
    return () => {
      alive = false;
    };
  }, [call]);

  return (
    <article className="mt-4 rounded-3xl bg-white p-5 shadow-sm">
      <h2 className="font-semibold">Our clicks vs AWIN clicks (7 days)</h2>
      <p className="mt-1 text-xs text-[#6B7080]">
        We log every request to a shop link, bots included. AWIN only counts a click when a real browser reaches awin1.com and passes
        AWIN&apos;s bot and duplicate filter, and its numbers can lag a few hours. <b>Human</b> = clicked in a real browser and not a bot burst;
        that is the number to compare with AWIN.
      </p>
      {error && <p className="mt-3 text-sm text-[#B42318]">{error}</p>}
      {data && !data.configured && <p className="mt-3 text-sm text-[#B54708]">AWIN_API_TOKEN / AWIN_PUBLISHER_ID not set on the server — AWIN column empty.</p>}
      {data?.awinError && <p className="mt-3 text-sm text-[#B54708]">AWIN report: {data.awinError}</p>}
      {data && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['All requests (ops)', data.totals.ourClicks],
              ['Bots / no browser', data.totals.botClicks],
              ['Human clicks', data.totals.humanClicks],
              ['AWIN clicks', data.totals.awinClicks],
            ].map(([label, v]) => (
              <div key={String(label)} className="rounded-2xl bg-[#F7F8FB] p-3">
                <p className="text-xs text-[#6B7080]">{label}</p>
                <p className="mt-1 text-xl font-semibold">{num(v as number | null)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="text-left text-xs text-[#6B7080]">
                  <th className="py-1 pr-3">Day</th>
                  <th className="py-1 pr-3 text-right">All</th>
                  <th className="py-1 pr-3 text-right">Bots</th>
                  <th className="py-1 pr-3 text-right">Human</th>
                  <th className="py-1 pr-3 text-right">AWIN clicks</th>
                  <th className="py-1 text-right">AWIN sales</th>
                </tr>
              </thead>
              <tbody>
                {[...data.days].reverse().map(d => (
                  <tr key={d.day} className="border-t border-[#EEF0F4]">
                    <td className="py-1.5 pr-3">{dayLabel(d.day)}</td>
                    <td className="py-1.5 pr-3 text-right">{num(d.ourClicks)}</td>
                    <td className="py-1.5 pr-3 text-right text-[#B42318]">{num(d.botClicks)}</td>
                    <td className="py-1.5 pr-3 text-right font-semibold">{num(d.humanClicks)}</td>
                    <td className="py-1.5 pr-3 text-right font-semibold">{num(d.awinClicks)}</td>
                    <td className="py-1.5 text-right">{num(d.awinSales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.shops.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-[#6B7080]">
                    <th className="py-1 pr-3">Shop</th>
                    <th className="py-1 pr-3 text-right">All</th>
                    <th className="py-1 pr-3 text-right">Human</th>
                    <th className="py-1 pr-3 text-right">AWIN clicks</th>
                    <th className="py-1 text-right">AWIN sales</th>
                  </tr>
                </thead>
                <tbody>
                  {data.shops.map(s => (
                    <tr key={s.merchantId || s.vendor} className="border-t border-[#EEF0F4]">
                      <td className="py-1.5 pr-3">{s.vendor || s.merchantId}</td>
                      <td className="py-1.5 pr-3 text-right">{num(s.ourClicks)}</td>
                      <td className="py-1.5 pr-3 text-right font-semibold">{num(s.humanClicks)}</td>
                      <td className="py-1.5 pr-3 text-right font-semibold">{num(s.awinClicks)}</td>
                      <td className="py-1.5 text-right">{num(s.awinSales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </article>
  );
}
