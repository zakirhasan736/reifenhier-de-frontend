'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bug, Eye, EyeOff, RefreshCw, Star } from 'lucide-react';

/**
 * Customer reviews from the site's "Wie gefällt Ihnen Reifexa?" button.
 * Uses the existing admin endpoints (GET/PATCH /api/admin/reviews), which
 * accept the same admin login token the ops desk already holds — no extra
 * token to paste.
 */
export type SiteReview = {
  _id: string;
  kind: 'bug' | 'satisfaction';
  rating: number;
  message: string;
  createdAt: string;
  published: boolean;
};

type Filter = 'all' | 'ratings' | 'bugs' | 'hidden';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ratings', label: 'Ratings' },
  { id: 'hidden', label: 'Not on site' },
  { id: 'bugs', label: 'Bug reports' },
];
const PAGE = 50;

const when = (d: string) =>
  new Date(d).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} von 5 Sternen`}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          size={size}
          className={i <= Math.round(value) ? 'fill-[#F5A524] text-[#F5A524]' : 'fill-[#E4E8F0] text-[#E4E8F0]'}
        />
      ))}
    </span>
  );
}

export default function ReviewsPanel({ api, token }: { api: string; token: string }) {
  const [items, setItems] = useState<SiteReview[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [saving, setSaving] = useState('');

  const request = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${api}/api/admin/reviews${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error(res.status === 401 ? 'Session expired – please sign in again.' : `Error ${res.status}`);
      return res.json();
    },
    [api, token],
  );

  const load = useCallback(
    async (offset = 0) => {
      setLoading(true);
      setError('');
      try {
        const page: SiteReview[] = await request(`?offset=${offset}`);
        setItems(prev => (offset ? [...prev, ...page] : page));
        setMore(page.length === PAGE);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load reviews.');
      } finally {
        setLoading(false);
      }
    },
    [request],
  );

  useEffect(() => {
    void load(0);
  }, [load]);

  async function togglePublished(r: SiteReview) {
    setSaving(r._id);
    try {
      const updated: SiteReview = await request(`/${r._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ published: !r.published }),
      });
      setItems(prev => prev.map(x => (x._id === r._id ? { ...x, published: updated.published } : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setSaving('');
    }
  }

  const stats = useMemo(() => {
    const ratings = items.filter(r => r.kind === 'satisfaction');
    const dist = [5, 4, 3, 2, 1].map(star => ({ star, count: ratings.filter(r => r.rating === star).length }));
    const avg = ratings.length ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length : 0;
    const weekAgo = Date.now() - 7 * 86400000;
    return {
      ratings: ratings.length,
      avg,
      dist,
      published: ratings.filter(r => r.published).length,
      bugs: items.length - ratings.length,
      thisWeek: items.filter(r => new Date(r.createdAt).getTime() >= weekAgo).length,
    };
  }, [items]);

  const shown = items.filter(r =>
    filter === 'all'
      ? true
      : filter === 'ratings'
        ? r.kind === 'satisfaction'
        : filter === 'bugs'
          ? r.kind === 'bug'
          : r.kind === 'satisfaction' && !r.published,
  );

  return (
    <section className="mt-4 flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <article className="rounded-3xl bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7080]">Average</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {stats.ratings ? stats.avg.toFixed(1).replace('.', ',') : '–'}
            <span className="text-base font-medium text-[#6B7080]"> / 5</span>
          </p>
          <div className="mt-1">
            <Stars value={stats.avg} size={16} />
          </div>
        </article>
        <article className="rounded-3xl bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7080]">Ratings</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{stats.ratings}</p>
          <p className="mt-1 text-xs text-[#6B7080]">{stats.published} text{stats.published === 1 ? '' : 's'} shown on the site</p>
        </article>
        <article className="rounded-3xl bg-white p-4 shadow-sm sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7080]">Last 7 days</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{stats.thisWeek}</p>
          <p className="mt-1 text-xs text-[#6B7080]">new messages (ratings + bugs)</p>
        </article>
        <article className="col-span-2 rounded-3xl bg-white p-4 shadow-sm sm:col-span-1 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7080]">Stars</p>
          <ul className="mt-2 flex flex-col gap-1">
            {stats.dist.map(d => (
              <li key={d.star} className="flex items-center gap-2 text-xs">
                <span className="w-3 tabular-nums text-[#5C6370]">{d.star}</span>
                <Star size={11} className="fill-[#F5A524] text-[#F5A524]" />
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F6]">
                  <span
                    className="block h-full rounded-full bg-[#F5A524]"
                    style={{ width: `${stats.ratings ? (d.count / stats.ratings) * 100 : 0}%` }}
                  />
                </span>
                <span className="w-5 text-right tabular-nums text-[#5C6370]">{d.count}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <article className="rounded-3xl bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">What customers said</h2>
            <p className="mt-0.5 text-xs text-[#6B7080]">
              Newest first. Star ratings always count; a written text appears on the site only after you switch it on.
            </p>
          </div>
          <button
            type="button"
            onClick={() => load(0)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F2F4F8] px-3 py-1.5 text-sm font-semibold"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        <div className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {FILTERS.map(f => {
            const count =
              f.id === 'all' ? items.length : f.id === 'ratings' ? stats.ratings : f.id === 'bugs' ? stats.bugs : stats.ratings - stats.published;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${
                  filter === f.id ? 'bg-[#12141C] text-white' : 'bg-[#F2F4F8] text-[#3A4050]'
                }`}
              >
                {f.label} <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        {error ? <p className="mt-3 rounded-2xl bg-[#FEF3F2] px-3 py-2 text-sm text-[#B42318]">{error}</p> : null}
        {loading && !items.length ? <div className="mt-4 h-28 animate-pulse rounded-2xl bg-[#F2F4F8]" /> : null}
        {!loading && !error && !shown.length ? (
          <p className="mt-4 rounded-2xl bg-[#F7F8FB] px-4 py-6 text-center text-sm text-[#6B7080]">No reviews here yet.</p>
        ) : null}

        <ul className="mt-3 flex flex-col gap-2">
          {shown.map(r => (
            <li key={r._id} className="rounded-2xl border border-[#EEF0F4] p-3 sm:p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {r.kind === 'bug' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4E5] px-2 py-0.5 text-xs font-semibold text-[#7A4B00]">
                    <Bug size={12} /> Bug report
                  </span>
                ) : (
                  <Stars value={r.rating} />
                )}
                <span className="text-xs text-[#6B7080]">{when(r.createdAt)}</span>
                {r.kind === 'satisfaction' ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      r.published ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#F2F4F8] text-[#5C6370]'
                    }`}
                  >
                    {r.published ? 'On site' : 'Not on site'}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-[#16171A]">{r.message}</p>
              {r.kind === 'satisfaction' ? (
                <button
                  type="button"
                  disabled={saving === r._id}
                  onClick={() => togglePublished(r)}
                  className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                    r.published ? 'bg-[#F2F4F8] text-[#3A4050]' : 'bg-[#3A64F6] text-white'
                  }`}
                >
                  {r.published ? <EyeOff size={13} /> : <Eye size={13} />}
                  {r.published ? 'Hide from site' : 'Show on site'}
                </button>
              ) : null}
            </li>
          ))}
        </ul>

        {more ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => load(items.length)}
            className="mt-3 w-full rounded-2xl bg-[#F2F4F8] py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {loading ? 'Loading…' : 'Load older reviews'}
          </button>
        ) : null}
      </article>
    </section>
  );
}
