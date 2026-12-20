'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Search, Trash2 } from 'lucide-react';
import PhotoCarScene from '@/components/wheels/PhotoCarScene';
import { BODY_LABEL, type BodyType } from '@/components/wheels/WheelPreview';
import { fromApi, type ApiCarPhoto } from '@/libs/carPhotos';

/**
 * Ops → Autofotos. Pick a real, freely licensed photo of a car model from
 * Wikimedia Commons and mark its wheels once. The wheel preview on /felgen
 * then shows the shop's rim on that photo for every visitor with that car.
 * Only CC0 / CC BY / CC BY-SA / public-domain files are offered by the API;
 * the credit line is printed under every preview.
 */
type Candidate = {
  title: string;
  url: string;
  pageUrl: string;
  width: number;
  height: number;
  license: string;
  licenseUrl?: string;
  artist: string;
  side: boolean;
};
type Pt = { x: number; y: number };
type Saved = ApiCarPhoto & { updatedAt?: string };

const POPULAR = ['VW Golf', 'VW Polo', 'VW Tiguan', 'VW Passat', 'BMW 3er', 'Audi A4', 'Mercedes-Benz C-Klasse', 'Skoda Octavia', 'Opel Corsa', 'Ford Focus', 'Seat Leon', 'Tesla Model 3'];

export default function CarPhotosPanel({ api, token }: { api: string; token: string }) {
  const [make, setMake] = useState('VW');
  const [model, setModel] = useState('Golf');
  const [cands, setCands] = useState<Candidate[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [pick, setPick] = useState<Candidate | null>(null);
  const [front, setFront] = useState<Pt | null>(null);
  const [rear, setRear] = useState<Pt | null>(null);
  const [r, setR] = useState(0.075);
  const [rimRatio, setRimRatio] = useState(0.66);
  const [squash, setSquash] = useState(1);
  const [rimInch, setRimInch] = useState(17);
  const [body, setBody] = useState<BodyType>('kompakt');
  const [saved, setSaved] = useState<Saved[]>([]);
  const [done, setDone] = useState('');
  // preview with a real wheel photo from the catalogue (never a drawn rim)
  const [sampleRim, setSampleRim] = useState<string | undefined>(undefined);
  useEffect(() => {
    fetch(`${api}/api/wheels?limit=1&sort=offers`)
      .then(r => r.json())
      .then(j => setSampleRim(j?.wheels?.[0]?.image))
      .catch(() => {});
  }, [api]);

  const call = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${api}/api/admin/wheels${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
      return body;
    },
    [api, token],
  );

  const loadSaved = useCallback(() => {
    call('/car-photos')
      .then(setSaved)
      .catch(() => setSaved([]));
  }, [call]);
  useEffect(loadSaved, [loadSaved]);

  const search = async (mk = make, md = model) => {
    setBusy('search');
    setError('');
    setPick(null);
    try {
      const j = await call(`/car-photo/candidates?make=${encodeURIComponent(mk)}&model=${encodeURIComponent(md)}`);
      setCands(j.candidates || []);
      if (!j.candidates?.length) setError('No freely licensed photos found — try a shorter model name (e.g. "Golf" instead of "Golf 7").');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed');
    } finally {
      setBusy('');
    }
  };

  const choose = (c: Candidate) => {
    setPick(c);
    setFront(null);
    setRear(null);
    setDone('');
  };

  const draft: ApiCarPhoto | null = useMemo(
    () =>
      pick && front && rear
        ? {
            key: 'draft',
            make,
            model,
            url: pick.url,
            pageUrl: pick.pageUrl,
            width: pick.width,
            height: pick.height,
            license: pick.license,
            licenseUrl: pick.licenseUrl,
            artist: pick.artist,
            front,
            rear,
            r,
            squash,
            rimR: r * rimRatio,
            rimInch,
            body,
          }
        : null,
    [pick, front, rear, make, model, r, squash, rimRatio, rimInch, body],
  );

  const mark = (e: React.MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const p = { x: +((e.clientX - box.left) / box.width).toFixed(4), y: +((e.clientY - box.top) / box.height).toFixed(4) };
    // the wheel further left is "front" for a car facing left; order doesn't matter for drawing
    if (!front || (front && rear)) {
      setFront(p);
      setRear(null);
    } else setRear(p);
  };

  const save = async () => {
    if (!draft) return;
    setBusy('save');
    setError('');
    try {
      await call('/car-photo', { method: 'PUT', body: JSON.stringify({ ...draft, title: pick?.title }) });
      setDone(`${make} ${model} saved — live on /felgen within 15 minutes.`);
      loadSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setBusy('');
    }
  };

  const remove = async (key: string) => {
    setBusy(key);
    try {
      await call(`/car-photo/${encodeURIComponent(key)}`, { method: 'DELETE' });
      loadSaved();
    } finally {
      setBusy('');
    }
  };

  const W = pick?.width || 1280;
  const H = pick?.height || 800;
  const ring = (p: Pt | null, label: string) =>
    p ? (
      <g>
        <ellipse cx={p.x * W} cy={p.y * H} rx={r * W} ry={r * W * squash} fill="none" stroke="#22C55E" strokeWidth={4} />
        <ellipse cx={p.x * W} cy={p.y * H} rx={r * rimRatio * W} ry={r * rimRatio * W * squash} fill="none" stroke="#F5A524" strokeWidth={3} strokeDasharray="10 6" />
        <circle cx={p.x * W} cy={p.y * H} r={6} fill="#22C55E" />
        <text x={p.x * W} y={p.y * H - r * W * squash - 10} textAnchor="middle" fontSize={28} fontWeight={700} fill="#22C55E">
          {label}
        </text>
      </g>
    ) : null;

  return (
    <div className="space-y-5">
      <section className="rounded-[16px] border border-[#E4E8F0] bg-white p-4 sm:p-5">
        <h2 className="text-lg font-bold">Real car photos for the wheel preview</h2>
        <p className="mt-1 text-sm text-[#5C6370]">
          Search a model, pick a <b>straight side view</b>, click the centre of the front and rear wheel, adjust the rings, save. Photos come from Wikimedia Commons under free licences only (CC0, CC BY, CC BY-SA, public domain); the author credit is shown automatically.
        </p>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={e => {
            e.preventDefault();
            search();
          }}
        >
          <input value={make} onChange={e => setMake(e.target.value)} placeholder="Make (VW)" aria-label="Make" className="rounded-[10px] border border-[#DADFE8] px-3 py-2 text-sm sm:w-40" />
          <input value={model} onChange={e => setModel(e.target.value)} placeholder="Model (Golf)" aria-label="Model" className="flex-1 rounded-[10px] border border-[#DADFE8] px-3 py-2 text-sm" />
          <button type="submit" disabled={busy === 'search'} className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#12141C] px-4 py-2 text-sm font-semibold !text-white disabled:opacity-60 [&_*]:!text-white">
            <Search size={16} />
            {busy === 'search' ? 'Searching…' : 'Search Commons'}
          </button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {POPULAR.map(n => {
            const [mk, ...rest] = n.split(' ');
            const md = rest.join(' ');
            return (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setMake(mk);
                  setModel(md);
                  search(mk, md);
                }}
                className="rounded-full bg-[#F2F4F8] px-3 py-1 text-[12.5px] font-semibold text-[#3A4050]"
              >
                {n}
              </button>
            );
          })}
        </div>
        {error ? <p className="mt-3 text-sm text-[#C2410C]">{error}</p> : null}
      </section>

      {cands.length && !pick ? (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {cands.map(c => (
            <button key={c.title} type="button" onClick={() => choose(c)} className="overflow-hidden rounded-[12px] border border-[#E4E8F0] bg-white text-left hover:border-[#12141C]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.url} alt={c.title} loading="lazy" className="aspect-[16/10] w-full object-cover" />
              <span className="block p-2 text-[11.5px] leading-snug">
                {c.side ? <b className="mr-1 rounded bg-[#DCFCE7] px-1 text-[#166534]">side view</b> : null}
                <span className="text-[#5C6370]">
                  {c.license} · {c.artist}
                </span>
              </span>
            </button>
          ))}
        </section>
      ) : null}

      {pick ? (
        <section className="grid gap-4 rounded-[16px] border border-[#E4E8F0] bg-white p-4 sm:p-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="min-w-0">
            <p className="mb-2 text-sm font-semibold">
              {!front ? '1. Click the centre of the FRONT wheel' : !rear ? '2. Click the centre of the REAR wheel' : 'Adjust the rings so green = tyre edge, orange = rim edge'}
            </p>
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full cursor-crosshair rounded-[12px]" onClick={mark} role="img" aria-label="Mark wheels">
              <image href={pick.url} x={0} y={0} width={W} height={H} preserveAspectRatio="xMidYMid slice" />
              {ring(front, 'front')}
              {ring(rear, 'rear')}
            </svg>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              <button type="button" onClick={() => setPick(null)} className="rounded-full bg-[#F2F4F8] px-3 py-1 font-semibold">
                ← Other photo
              </button>
              <button
                type="button"
                onClick={() => {
                  setFront(null);
                  setRear(null);
                }}
                className="rounded-full bg-[#F2F4F8] px-3 py-1 font-semibold"
              >
                Reset marks
              </button>
              <a href={pick.pageUrl} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#F2F4F8] px-3 py-1 font-semibold">
                Licence page ↗
              </a>
            </div>
          </div>
          <div className="min-w-0 space-y-3 text-sm">
            <Slider label="Tyre size (green)" value={r} min={0.03} max={0.16} step={0.001} onChange={setR} />
            <Slider label="Rim size (orange)" value={rimRatio} min={0.45} max={0.85} step={0.01} onChange={setRimRatio} />
            <Slider label="Oval (for slight angles)" value={squash} min={0.6} max={1.15} step={0.01} onChange={setSquash} />
            <label className="flex items-center justify-between gap-2">
              <span>Rim size on the photo</span>
              <select value={rimInch} onChange={e => setRimInch(+e.target.value)} className="rounded-[8px] border border-[#DADFE8] px-2 py-1">
                {[14, 15, 16, 17, 18, 19, 20, 21, 22].map(n => (
                  <option key={n} value={n}>
                    {n}″
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Body type</span>
              <select value={body} onChange={e => setBody(e.target.value as BodyType)} className="rounded-[8px] border border-[#DADFE8] px-2 py-1">
                {(Object.keys(BODY_LABEL) as BodyType[]).map(b => (
                  <option key={b} value={b}>
                    {BODY_LABEL[b]}
                  </option>
                ))}
              </select>
            </label>
            {draft ? (
              <div>
                <p className="mb-1 font-semibold">Preview (wheel from the catalogue, 18″)</p>
                <PhotoCarScene photo={fromApi(draft)} image={sampleRim} rimInch={18} />
              </div>
            ) : null}
            <button type="button" disabled={!draft || busy === 'save'} onClick={save} className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#16A34A] px-4 py-2.5 font-semibold !text-white disabled:opacity-50 [&_*]:!text-white">
              <Check size={16} />
              {busy === 'save' ? 'Saving…' : `Save for ${make} ${model}`}
            </button>
            {done ? <p className="text-[#166534]">{done}</p> : null}
          </div>
        </section>
      ) : null}

      <section className="rounded-[16px] border border-[#E4E8F0] bg-white p-4 sm:p-5">
        <h3 className="font-bold">Live photos ({saved.length})</h3>
        {saved.length ? (
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map(p => (
              <li key={p.key} className="rounded-[12px] border border-[#E4E8F0] p-2">
                <PhotoCarScene photo={fromApi(p)} image={sampleRim} rimInch={p.rimInch || 17} />
                <div className="mt-1 flex items-center justify-between gap-2">
                  <b className="truncate text-sm">
                    {p.make} {p.model}
                  </b>
                  <button type="button" onClick={() => remove(p.key)} disabled={busy === p.key} className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-1 text-[12px] font-semibold text-[#B91C1C]">
                    <Trash2 size={13} />
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-[#5C6370]">None yet. Until a model has a photo, the preview shows the drawn car.</p>
        )}
      </section>
    </div>
  );
}

function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="tabular-nums text-[#5C6370]">{value.toFixed(3)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} className="w-full accent-[#12141C]" />
    </label>
  );
}
