'use client';

/** /ops → auto-api tab: who looked at the Auto-API, who is in the checkout, orders, data. */

export type AutoApiData = {
  funnel: Record<'pricing_view' | 'plan_select' | 'checkout_view' | 'form_start' | 'submit', number>;
  byPlan: Record<string, { plan_select: number; checkout_view: number; submit: number }>;
  sources: { source: string; n: number }[];
  applications: { pending: number; active: number; revoked: number };
  recent: {
    _id: string; email: string; company?: string; name?: string; plan: string; billing?: string; status: string;
    createdAt: string; lastUsedAt?: string; requestsToday: number; paidUntil?: string; website?: string; useCase?: string;
  }[];
  revenue: { mrr: number; activePaid: number };
  usageToday: { requests: number; keys: number };
  data: {
    models: number; withSizes: number; reviewed: number; unreviewed: number; failed: number; visitorRequested: number;
    variants: number; records: number; recordsWithIndex: number; aiRecords: number; sizes: number; makes: number;
    yearFrom: number | null; yearTo: number | null; planCoverage: { free: number; pro: number; advanced: number };
    versions?: number; modelsWithVersions?: number; versionSizes?: number; versionSizesNotSold?: number;
  };
};

const num = (n?: number) => new Intl.NumberFormat('de-DE').format(Number(n) || 0);
const eur = (n?: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '–');
const day = (d?: string) => (d ? new Date(d).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–');
const PLAN = { free: 'Free', pro: 'Pro', advanced: 'Advanced' } as Record<string, string>;
const STEPS: [keyof AutoApiData['funnel'], string][] = [
  ['pricing_view', 'Viewed prices (/auto-api)'],
  ['plan_select', 'Clicked a plan'],
  ['checkout_view', 'Opened checkout'],
  ['form_start', 'Started the form'],
  ['submit', 'Sent the order'],
];

export default function AutoApiPanel({ data }: { data: AutoApiData | null }) {
  if (!data) return <p className="mt-5 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm">Auto-API numbers are loading … (needs the backend update)</p>;
  const f = data.funnel;
  const top = Math.max(1, ...STEPS.map(([k]) => f[k]));
  const d = data.data;
  const planRows = Object.entries(data.byPlan).sort((a, b) => b[1].checkout_view - a[1].checkout_view);
  return (
    <section className="mt-5 space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <Tile label="Leads in checkout" value={num(f.checkout_view)} hint={`${pct(f.checkout_view, f.pricing_view)} of price-page visitors`} />
        <Tile label="Orders sent" value={num(f.submit)} hint={`${pct(f.submit, f.checkout_view)} of checkout visitors`} strong />
        <Tile label="Waiting for you" value={num(data.applications.pending)} hint="pending: check, send invoice, activate" warn={data.applications.pending > 0} />
        <Tile label="Monthly revenue (MRR)" value={eur(data.revenue.mrr)} hint={`${data.revenue.activePaid} paying · ${data.applications.active} active keys · ${num(data.usageToday.requests)} API calls today`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <article className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="!text-[16px] !leading-6 font-semibold">Funnel (visitors, selected period)</h2>
          <div className="mt-4 space-y-2.5">
            {STEPS.map(([k, label], i) => (
              <div key={k} className="grid grid-cols-[110px_1fr_56px] items-center gap-2 text-sm sm:grid-cols-[170px_1fr_70px] sm:gap-3">
                <span className="text-[#3A4050]">{label}</span>
                <span className="h-3 overflow-hidden rounded-full bg-[#EEF1F7]">
                  <span className="block h-full rounded-full bg-[#3A64F6]" style={{ width: `${(f[k] / top) * 100}%`, opacity: 1 - i * 0.12 }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{num(f[k])}</span>
              </div>
            ))}
          </div>
        </article>
        <article className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="!text-[16px] !leading-6 font-semibold">Leads by plan</h2>
          {planRows.length ? (
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-left text-xs text-[#6B7080]"><th className="py-1">Plan</th><th>Clicked</th><th>Checkout</th><th>Ordered</th></tr></thead>
              <tbody>
                {planRows.map(([id, r]) => (
                  <tr key={id} className="border-t border-[#EEF1F7]"><td className="py-1.5 font-semibold">{PLAN[id] || id}</td><td>{r.plan_select}</td><td>{r.checkout_view}</td><td className="font-semibold">{r.submit}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="mt-3 text-sm text-[#6B7080]">No plan clicks in this period yet.</p>}
          <h3 className="mt-5 !text-[14px] !leading-5 font-semibold">Where checkout visitors came from</h3>
          <p className="mt-1 text-sm text-[#3A4050]">{data.sources.length ? data.sources.map((s) => `${s.source} (${s.n})`).join(' · ') : '–'}</p>
        </article>
      </div>

      <article className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="!text-[16px] !leading-6 font-semibold">Latest orders</h2>
        <p className="mt-1 text-xs text-[#6B7080]">Activate a key in /admin-fitment after payment. Paid plans: send the invoice first.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="text-left text-xs text-[#6B7080]"><th className="py-1">When</th><th>Customer</th><th>Plan</th><th>Status</th><th>Calls today</th><th>Paid until</th></tr></thead>
            <tbody>
              {data.recent.length ? data.recent.map((a) => (
                <tr key={a._id} className="border-t border-[#EEF1F7] align-top">
                  <td className="py-2 whitespace-nowrap">{day(a.createdAt)}</td>
                  <td className="py-2"><span className="font-semibold">{a.company || a.name || '–'}</span><br /><span className="text-xs text-[#6B7080]">{a.email}{a.website ? ` · ${a.website}` : ''}</span></td>
                  <td className="py-2">{PLAN[a.plan] || a.plan}{a.billing === 'yearly' ? ' · yearly' : ''}</td>
                  <td className="py-2"><Status s={a.status} /></td>
                  <td className="py-2 tabular-nums">{num(a.requestsToday)}</td>
                  <td className="py-2 whitespace-nowrap">{a.paidUntil ? new Date(a.paidUntil).toLocaleDateString('de-DE') : '–'}</td>
                </tr>
              )) : <tr><td colSpan={6} className="py-3 text-[#6B7080]">No orders yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </article>

      <article className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="!text-[16px] !leading-6 font-semibold">What the API sells today (vehicle data)</h2>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          <Mini label="Model families with sizes" value={num(d.withSizes)} sub={`${num(d.models)} in total`} />
          <Mini label="Checked by you" value={num(d.reviewed)} sub={`${pct(d.reviewed, d.withSizes)} · ${num(d.unreviewed)} AI only`} />
          <Mini label="Generations" value={num(d.variants)} sub={`${num(d.versions)} versions (engine/trim) · goal 5.000+`} />
          <Mini label="Size records" value={num(d.records)} sub={`${pct(d.recordsWithIndex, d.records)} with load/speed index`} />
          <Mini label="Different tyre sizes" value={num(d.sizes)} sub={`${d.makes} makes`} />
          <Mini label="Build years" value={d.yearFrom ? `${d.yearFrom}–${d.yearTo}` : '–'} sub={`${num(d.visitorRequested)} added by visitors`} />
        </div>
        <h3 className="mt-5 !text-[14px] !leading-5 font-semibold">Plan coverage (models with data)</h3>
        <div className="mt-2 space-y-2 text-sm">
          <Cover label="Free · top 50" have={d.planCoverage.free} of={50} />
          <Cover label="Pro · top 500" have={d.planCoverage.pro} of={500} />
          <Cover label="Advanced · all" have={d.planCoverage.advanced} of={Math.max(d.planCoverage.advanced, d.models)} />
        </div>
        {d.versionSizes ? <p className="mt-3 text-xs text-[#3A4050]">Versions in {num(d.modelsWithVersions)} models · {pct(d.versionSizesNotSold || 0, d.versionSizes)} of their sizes are not sold by our shops – check those first.</p> : null}
        {d.failed ? <p className="mt-3 text-xs text-[#B54708]">{num(d.failed)} models could not be filled by the AI – review them in /admin-fitment.</p> : null}
      </article>
    </section>
  );
}

function Tile({ label, value, hint, strong, warn }: { label: string; value: string; hint?: string; strong?: boolean; warn?: boolean }) {
  return (
    <article className={`rounded-3xl p-5 shadow-sm ${warn ? 'bg-[#FFF4E5]' : strong ? 'bg-[#12141C] text-white' : 'bg-white'}`}>
      <p className={`text-sm ${strong ? '!text-white/70' : 'text-[#6B7080]'}`}>{label}</p>
      <p className={`mt-1 text-3xl font-bold tabular-nums ${strong ? '!text-white' : 'text-[#12141C]'}`}>{value}</p>
      {hint ? <p className={`mt-1 text-xs ${strong ? '!text-white/70' : 'text-[#6B7080]'}`}>{hint}</p> : null}
    </article>
  );
}
function Mini({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-[#F6F8FC] p-3">
      <p className="text-xs text-[#6B7080]">{label}</p>
      <p className="mt-0.5 text-xl font-bold tabular-nums">{value}</p>
      {sub ? <p className="text-[11px] text-[#6B7080]">{sub}</p> : null}
    </div>
  );
}
function Cover({ label, have, of }: { label: string; have: number; of: number }) {
  const p = of ? Math.min(100, Math.round((have / of) * 100)) : 0;
  return (
    <div className="grid grid-cols-[120px_1fr_90px] items-center gap-3">
      <span>{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-[#EEF1F7]"><span className={`block h-full rounded-full ${p >= 95 ? 'bg-[#0E9F6E]' : p >= 60 ? 'bg-[#3A64F6]' : 'bg-[#F79009]'}`} style={{ width: `${p}%` }} /></span>
      <span className="text-right tabular-nums">{num(have)} / {num(of)}</span>
    </div>
  );
}
function Status({ s }: { s: string }) {
  const c = s === 'active' ? 'bg-[#E8F7EE] text-[#0E7A4F]' : s === 'pending' ? 'bg-[#FFF4E5] text-[#B54708]' : 'bg-[#F2F4F7] text-[#5C6370]';
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c}`}>{s}</span>;
}
