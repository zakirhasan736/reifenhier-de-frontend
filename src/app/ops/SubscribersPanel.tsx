'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';

type State = 'confirmed' | 'waiting' | 'unsubscribed';
type Filter = 'all' | State;
type Row = {
  id: string; email: string; state: State; source: string; signedUp: string | null; confirmed: string | null; left: string | null;
  weekly: boolean; monthly: boolean; size: string; lastWeekly: string; lastMonthly: string;
};
type Data = {
  page: number; pages: number; total: number; newThisWeek: number; counts: Record<Filter, number>;
  mail: { ready: boolean; automatic: boolean }; rows: Row[];
};

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'waiting', label: 'Not confirmed' },
  { id: 'unsubscribed', label: 'Left' },
];
const BADGE: Record<State, { text: string; style: string }> = {
  confirmed: { text: 'Confirmed', style: 'bg-[#E7F8EF] text-[#0B6B47]' },
  waiting: { text: 'Not confirmed', style: 'bg-[#FFF4E5] text-[#7A4B00]' },
  unsubscribed: { text: 'Left', style: 'bg-[#EEF0F5] text-[#4A5060]' },
};
const SOURCE: Record<string, string> = { footer_form: 'Footer form' };

const day = (d: string | null) => (d ? new Date(d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' }) : '–');
const gets = (r: Row) => (r.state === 'unsubscribed' ? '–' : [r.weekly && 'Weekly', r.monthly && 'Monthly'].filter(Boolean).join(', ') || 'Nothing');
/** "weekly-2026-12-31" → "31.12.2026" */
const lastMail = (r: Row) => {
  const days = [r.lastWeekly, r.lastMonthly].map(k => /(\d{4}-\d{2}-\d{2})$/.exec(k)?.[1] || '').filter(Boolean).sort();
  return days.length ? days[days.length - 1].split('-').reverse().join('.') : '–';
};

function Badge({ state }: { state: State }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${BADGE[state].style}`}>{BADGE[state].text}</span>;
}

/** Newsletter readers: a table on wide screens, one card per reader on phones. */
export default function SubscribersPanel({ api, token }: { api: string; token: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300);
    return () => clearTimeout(id);
  }, [query]);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const q = new URLSearchParams({ filter, page: String(page), ...(search ? { q: search } : {}) });
      const res = await fetch(`${api}/api/ops/subscribers?${q}`, { headers: { Authorization: `Bearer ${token}` }, signal });
      if (!res.ok) throw new Error(res.status === 401 ? 'Session expired. Sign in again.' : res.status === 404 ? 'Update the backend first to see the subscribers.' : 'Could not load the subscribers.');
      setData((await res.json()) as Data);
      setError('');
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof Error ? e.message : 'Could not load the subscribers.');
    }
  }, [api, token, filter, page, search]);

  useEffect(() => {
    const c = new AbortController();
    void load(c.signal);
    const id = setInterval(() => { void load(c.signal); }, 60000);
    return () => { c.abort(); clearInterval(id); };
  }, [load]);

  async function download() {
    setBusy(true);
    try {
      const res = await fetch(`${api}/api/newsletter/export?format=csv`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = 'reifexa-subscribers.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('The download did not work.');
    } finally {
      setBusy(false);
    }
  }

  const head = 'px-3 py-2.5 text-left text-xs font-semibold text-[#6B7080]';
  const cell = 'px-3 py-3 align-middle';

  return (
    <article className="mt-4 min-w-0 rounded-3xl bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">Newsletter subscribers</h2>
          <p className="mt-1 text-sm text-[#5C6370]">
            {data ? `${data.counts.confirmed} get emails, ${data.newThisWeek} new in 7 days. ` : ''}
            {data ? (data.mail.automatic ? 'Automatic sending is on.' : data.mail.ready ? 'Automatic sending is off.' : 'No mail service is set up yet.') : ''}
          </p>
        </div>
        <button type="button" onClick={download} disabled={busy || !data?.counts.all} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#12141C] px-4 text-sm font-semibold text-white disabled:opacity-50">
          <Download size={16} /> Download CSV
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="group" aria-label="Filter">
          {FILTERS.map(f => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => { setFilter(f.id); setPage(1); }}
              className={`min-h-[44px] rounded-xl px-3.5 text-sm font-semibold ${filter === f.id ? 'bg-[#2443C9] text-white' : 'bg-[#F3F5FA] text-[#3A4050]'}`}>
              {f.label} {data ? data.counts[f.id] : ''}
            </button>
          ))}
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">Search an email address</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7080]" />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search email" className="h-11 w-full rounded-xl border border-[#D8DDE8] bg-white pl-9 pr-3 text-base outline-none focus:border-[#2443C9]" />
        </label>
      </div>

      {error ? <p className="mt-4 rounded-xl bg-[#FFF4E5] px-4 py-3 text-sm text-[#7A4B00]" role="alert">{error}</p> : null}
      {!data && !error ? <p className="mt-4 text-sm text-[#6B7080]">Loading…</p> : null}
      {data && !data.rows.length ? <p className="mt-4 rounded-xl bg-[#F3F5FA] px-4 py-6 text-center text-sm text-[#5C6370]">{search ? 'No subscriber with this address.' : 'Nobody here yet.'}</p> : null}

      {data?.rows.length ? (
        <>
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-sm">
              <thead><tr className="border-b border-[#E4E8F0]">
                {['Email', 'Status', 'Gets', 'Tyre size', 'Source', 'Signed up', 'Last email'].map(h => <th key={h} scope="col" className={head}>{h}</th>)}
              </tr></thead>
              <tbody>
                {data.rows.map(r => (
                  <tr key={r.id} className="border-b border-[#EEF0F5] last:border-0 hover:bg-[#F8F9FC]">
                    <td className={`${cell} max-w-[260px] font-medium [overflow-wrap:anywhere]`}>{r.email}</td>
                    <td className={cell}><Badge state={r.state} /></td>
                    <td className={cell}>{gets(r)}</td>
                    <td className={`${cell} whitespace-nowrap`}>{r.size || '–'}</td>
                    <td className={cell}>{SOURCE[r.source] || r.source || '–'}</td>
                    <td className={`${cell} whitespace-nowrap tabular-nums`}>{day(r.signedUp)}</td>
                    <td className={`${cell} whitespace-nowrap tabular-nums`}>{lastMail(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-4 grid gap-2.5 md:hidden">
            {data.rows.map(r => (
              <li key={r.id} className="rounded-2xl border border-[#E4E8F0] p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]">{r.email}</p>
                  <Badge state={r.state} />
                </div>
                <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {([['Signed up', day(r.signedUp)], ['Gets', gets(r)], ['Tyre size', r.size || '–'], ['Last email', lastMail(r)]] as const).map(([k, v]) => (
                    <div key={k}><dt className="text-xs text-[#6B7080]">{k}</dt><dd>{v}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>

          {data.pages > 1 ? (
            <div className="mt-4 flex items-center justify-between gap-3 text-sm">
              <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3F5FA] disabled:opacity-40"><ChevronLeft size={18} /></button>
              <span className="tabular-nums text-[#5C6370]">Page {data.page} of {data.pages}</span>
              <button type="button" aria-label="Next page" disabled={page >= data.pages} onClick={() => setPage(p => p + 1)} className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3F5FA] disabled:opacity-40"><ChevronRight size={18} /></button>
            </div>
          ) : null}
        </>
      ) : null}
    </article>
  );
}
