'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, ChevronDown, Minus, Plus, Share2, TriangleAlert, X } from 'lucide-react';
import {
  alternativeSizes,
  compareWheels,
  DEFAULT_CLEARANCE,
  rimWidthRange,
  sizeChangeEffects,
  wheelGeometry,
  type ClearanceInput,
  type SizeCell,
  type Status,
  type Wheel,
  type WheelComparison,
} from '@/libs/wheelFitment';

export type SizePrice = { minPrice: number; count: number };

const WIDTHS = [135, 145, 155, 165, 175, 185, 195, 205, 215, 225, 235, 245, 255, 265, 275, 285, 295, 305, 315, 325, 335];
const HEIGHTS = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85];
const RIMS = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
const RIM_WIDTHS = Array.from({ length: 16 }, (_, i) => 4.5 + i * 0.5); // 4.5 – 12
const OFFSETS = Array.from({ length: 101 }, (_, i) => i - 30); // −30 – 70
const SPACERS = [0, 5, 10, 15, 20, 25, 30];

const TONES = ['#5B6170', '#3A64F6', '#E8590C'] as const;
const NAMES = ['Serienrad', 'Rad B', 'Rad C'] as const;

const DEFAULTS: Wheel[] = [
  { width: 205, height: 55, diameter: 16, rimWidth: 6.5, et: 45, spacer: 0 },
  { width: 225, height: 45, diameter: 17, rimWidth: 7.5, et: 45, spacer: 0 },
];

const nf = (n: number, d = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const signed = (n: number, d = 0, unit = ' mm') => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${nf(Math.abs(n), d)}${unit}`;
const sizeText = (w: Pick<Wheel, 'width' | 'height' | 'diameter'>) => `${w.width}/${w.height} R${w.diameter}`;
const slugOf = (w: Pick<Wheel, 'width' | 'height' | 'diameter'>) => `${w.width}-${w.height}-r${w.diameter}`;
const jText = (x: number) => `${nf(x, x % 1 ? 1 : 0)}J`;

/* ---------- URL state: ?r=205-55-16-6.5-45-0~225-45-17-7.5-40-0 ---------- */
function encode(wheels: Wheel[]) {
  return wheels.map(w => [w.width, w.height, w.diameter, w.rimWidth, w.et, w.spacer].join('_')).join('~');
}
function decode(s: string | null): Wheel[] | null {
  if (!s) return null;
  const out: Wheel[] = [];
  for (const part of s.split('~').slice(0, 3)) {
    const [width, height, diameter, rimWidth, et, spacer] = part.split('_').map(Number);
    if (![width, height, diameter, rimWidth, et].every(Number.isFinite)) return null;
    if (width < 100 || width > 400 || height < 20 || height > 90 || diameter < 10 || diameter > 26) return null;
    out.push({ width, height, diameter, rimWidth, et, spacer: Number.isFinite(spacer) ? Math.max(0, Math.min(50, spacer)) : 0 });
  }
  return out.length >= 2 ? out : null;
}

/* ---------- small UI parts ---------- */
const selCls =
  'w-full appearance-none rounded-[10px] border border-[#E1E5EE] bg-mono-0 px-2.5 py-2 text-[15px] font-semibold text-[#16171A] tabular-nums focus:border-primary-100 focus:outline-none';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6B6E76]">{label}</span>
      {children}
    </label>
  );
}

function NumSelect({ value, options, onChange, fmt = String }: { value: number; options: number[]; onChange: (n: number) => void; fmt?: (n: number) => string }) {
  const list = options.includes(value) ? options : [...options, value].sort((a, b) => a - b);
  return (
    <select className={selCls} value={value} onChange={e => onChange(Number(e.target.value))}>
      {list.map(o => (
        <option key={o} value={o}>
          {fmt(o)}
        </option>
      ))}
    </select>
  );
}

const STATUS_STYLE: Record<Status, { cls: string; icon: React.ReactNode }> = {
  ok: { cls: 'bg-[#ECFDF3] text-[#067647]', icon: <Check size={14} /> },
  same: { cls: 'bg-[#F2F4F8] text-[#3A4050]', icon: <Minus size={14} /> },
  warn: { cls: 'bg-[#FFFAEB] text-[#B54708]', icon: <TriangleAlert size={14} /> },
  bad: { cls: 'bg-[#FEF3F2] text-[#B42318]', icon: <X size={14} /> },
};

/* ---------- wheel input card ---------- */
function WheelCard({
  idx,
  wheel,
  onChange,
  onRemove,
}: {
  idx: number;
  wheel: Wheel;
  onChange: (w: Wheel) => void;
  onRemove?: () => void;
}) {
  const g = wheelGeometry(wheel);
  const range = rimWidthRange(wheel.width, wheel.height);
  const rimOff = wheel.rimWidth < range.min || wheel.rimWidth > range.max;
  const set = (patch: Partial<Wheel>) => onChange({ ...wheel, ...patch });
  return (
    <fieldset className="min-w-0 rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <legend className="flex items-center gap-2 text-[15px] font-semibold text-[#16171A]">
          <span className="h-3 w-3 rounded-full" style={{ background: TONES[idx] }} />
          {NAMES[idx]}
          <span className="text-[12px] font-medium text-[#6B6E76]">{idx === 0 ? 'Ihre aktuelle Größe' : 'Neue Größe'}</span>
        </legend>
        {onRemove ? (
          <button type="button" onClick={onRemove} aria-label={`${NAMES[idx]} entfernen`} className="rounded-full p-1.5 text-[#6B6E76] hover:bg-[#F2F4F8]">
            <X size={16} />
          </button>
        ) : null}
      </div>

      <p className="mb-1.5 text-[12px] font-semibold text-[#404042]">Reifen</p>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Breite">
          <NumSelect value={wheel.width} options={WIDTHS} onChange={width => set({ width })} />
        </Field>
        <Field label="Querschnitt">
          <NumSelect value={wheel.height} options={HEIGHTS} onChange={height => set({ height })} />
        </Field>
        <Field label="Zoll">
          <NumSelect value={wheel.diameter} options={RIMS} onChange={diameter => set({ diameter })} fmt={n => `R${n}`} />
        </Field>
      </div>

      <p className="mb-1.5 mt-3 text-[12px] font-semibold text-[#404042]">Felge</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Felgenbreite">
          <NumSelect value={wheel.rimWidth} options={RIM_WIDTHS} onChange={rimWidth => set({ rimWidth })} fmt={jText} />
        </Field>
        <Field label="Einpresstiefe (ET)">
          <NumSelect value={wheel.et} options={OFFSETS} onChange={et => set({ et })} fmt={n => `ET${n}`} />
        </Field>
      </div>
      <p className={`mt-1.5 text-[12px] ${rimOff ? 'font-semibold text-[#B54708]' : 'text-[#6B6E76]'}`}>
        {rimOff ? 'Ungewöhnliche Kombination – ' : ''}Passende Felgenbreite für {wheel.width}/{wheel.height}: {jText(range.min)}–{jText(range.max)} (ideal {jText(range.rec)})
      </p>

      <div className="mt-3 rounded-[12px] bg-[#F7F8FB] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-[#404042]">Spurplatte je Rad</span>
          <span className="text-[12px] tabular-nums text-[#404042]">
            ET effektiv <b>{nf(g.etEff)}</b> mm
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SPACERS.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => set({ spacer: s })}
              className={`min-w-[44px] rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums ${
                wheel.spacer === s ? 'bg-[#16171A] text-mono-0' : 'bg-mono-0 text-[#3A4050] ring-1 ring-[#E1E5EE]'
              }`}
            >
              {s === 0 ? 'keine' : `${s} mm`}
            </button>
          ))}
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ['Ø Rad', `${nf(g.outer)} mm`],
          ['Flanke', `${nf(g.sidewall)} mm`],
          ['Backspace', `${nf(g.backspace)} mm`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-[10px] border border-[#EEF0F4] px-1 py-1.5">
            <dt className="text-[10.5px] text-[#6B6E76]">{k}</dt>
            <dd className="text-[13px] font-semibold tabular-nums text-[#16171A]">{v}</dd>
          </div>
        ))}
      </dl>
    </fieldset>
  );
}

/* ---------- to-scale cross-section, all wheels overlaid ---------- */
function CrossSection({ wheels, clearance }: { wheels: Wheel[]; clearance: ClearanceInput }) {
  const geos = wheels.map(wheelGeometry);
  const g0 = geos[0];
  // Vehicle context from the serienrad + measured room: strut (inside), fender lip (outside), arch (top).
  const strutX = -(g0.tyreInner + clearance.suspension);
  const fenderX = g0.tyreOuter + clearance.fender;
  const archR = g0.outer / 2 + clearance.wheelWell;
  // lateral extent (x: + = outboard/fender, − = inboard/suspension); hub face at 0
  const xs = wheels.flatMap((w, i) => [-geos[i].tyreInner, geos[i].tyreOuter, -geos[i].rimInner - 13, geos[i].rimOuter + 13]);
  const minX = Math.min(...xs, strutX - 16, -60) - 20;
  const maxX = Math.max(...xs, fenderX + 6, 40) + 20;
  const maxR = Math.max(...geos.map(g => g.outer / 2), archR + 6);
  const minR = Math.min(...geos.map(g => g.rimDiameter / 2)) - 70;
  const W = 640;
  const scale = W / (maxX - minX);
  const H = Math.round((maxR - minR + 40) * scale);
  const X = (x: number) => (x - minX) * scale;
  const Y = (r: number) => (maxR + 18 - r) * scale;

  return (
    <figure className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H + 44}`} className="mx-auto h-auto w-full max-w-[640px]" role="img" aria-label="Maßstäblicher Querschnitt der Räder">
        {/* vehicle context */}
        <rect x={X(strutX - 16)} y={Y(maxR + 10)} width={16 * scale} height={Y(minR + 40) - Y(maxR + 10)} rx={6} fill="#E6E9F0" />
        <text x={X(strutX - 8)} y={Y(minR + 30)} textAnchor="middle" fontSize={14} fill="#6B6E76">Federbein</text>
        <path
          d={`M${X(strutX)},${Y(archR)} L${X(fenderX)},${Y(archR)} L${X(fenderX)},${Y(archR - 26)}`}
          fill="none"
          stroke="#A5ADBD"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x={X(fenderX) - 4} y={Y(archR) - 6} textAnchor="end" fontSize={14} fill="#6B6E76">Kotflügel / Radhaus</text>
        {/* hub face */}
        <line x1={X(0)} x2={X(0)} y1={Y(maxR + 14)} y2={H + 4} stroke="#16171A" strokeWidth={1.5} strokeDasharray="5 4" />
        <text x={X(0)} y={H + 20} textAnchor="middle" fontSize={14} fill="#404042" fontWeight={600}>
          Radnabe
        </text>
        <text x={8} y={H + 40} fontSize={14} fill="#6B6E76">
          ← Fahrwerk / innen
        </text>
        <text x={W - 8} y={H + 40} fontSize={14} fill="#6B6E76" textAnchor="end">
          außen / Kotflügel →
        </text>

        {wheels.map((w, i) => {
          const g = geos[i];
          const tone = TONES[i];
          const dash = i === 0 ? '6 4' : undefined;
          const center = -g.etEff; // rim centre plane (x)
          const rimR = g.rimDiameter / 2;
          const tyreL = X(center - w.width / 2);
          const tyreR = X(center + w.width / 2);
          const fl = 12; // flange height (mm)
          const rimL = X(-g.rimInner);
          const rimRt = X(g.rimOuter);
          return (
            <g key={i} opacity={i === 0 ? 0.9 : 1}>
              {/* tyre */}
              <rect
                x={tyreL}
                y={Y(g.outer / 2)}
                width={tyreR - tyreL}
                height={Y(rimR) - Y(g.outer / 2)}
                rx={Math.min(26, (g.sidewall * scale) / 2)}
                fill={i === 0 ? 'none' : `${tone}1A`}
                stroke={tone}
                strokeWidth={2}
                strokeDasharray={dash}
              />
              {/* rim barrel + flanges */}
              <path
                d={`M${rimL},${Y(rimR + fl)} L${rimL},${Y(rimR)} L${rimRt},${Y(rimR)} L${rimRt},${Y(rimR + fl)}`}
                fill="none"
                stroke={tone}
                strokeWidth={2.5}
                strokeDasharray={dash}
              />
              {/* centre plane + disc to hub */}
              <line x1={X(center)} x2={X(center)} y1={Y(rimR)} y2={Y(minR + 30)} stroke={tone} strokeWidth={1.5} strokeDasharray="2 3" />
              <line x1={X(0)} x2={X(center)} y1={Y(minR + 26 + i * 22)} y2={Y(minR + 26 + i * 22)} stroke={tone} strokeWidth={1.5} markerEnd="" />
              <text x={(X(0) + X(center)) / 2} y={Y(minR + 30 + i * 22)} textAnchor="middle" fontSize={14} fontWeight={700} fill={tone}>
                ET {nf(g.etEff)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#404042]">
        {wheels.map((w, i) => (
          <span key={i} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0 w-5 border-t-2" style={{ borderColor: TONES[i], borderStyle: i === 0 ? 'dashed' : 'solid' }} />
            {NAMES[i]}: {sizeText(w)} · {jText(w.rimWidth)} ET{w.et}
            {w.spacer ? ` + ${w.spacer} mm Spurplatte` : ''}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/* ---------- fit check for one replacement wheel ---------- */
function FitCheck({ idx, wheel, cmp, price }: { idx: number; wheel: Wheel; cmp: WheelComparison; price?: SizePrice }) {
  const rows: { key: string; label: string; status: Status; text: string }[] = [
    {
      key: 'speedo',
      label: 'Tacho',
      status: cmp.status.speedo,
      text: `Bei 100 km/h laut Tacho fahren Sie ${nf(cmp.speedAt(100), 1)} km/h (Raddurchmesser ${signed(cmp.diameterPct, 1, ' %')})`,
    },
    {
      key: 'suspension',
      label: 'Fahrwerk',
      status: cmp.status.suspension,
      text:
        Math.abs(cmp.tyreInner) < 1 && Math.abs(cmp.rimInner) < 1
          ? 'Unverändert'
          : `Reifen ${nf(Math.abs(cmp.tyreInner))} mm ${cmp.tyreInner > 0 ? 'näher am' : 'weiter weg vom'} Federbein, Felge ${nf(Math.abs(cmp.rimInner))} mm ${cmp.rimInner > 0 ? 'näher' : 'weiter weg'} · Rest ${nf(cmp.left.suspension)} mm`,
    },
    {
      key: 'fender',
      label: 'Kotflügel',
      status: cmp.status.fender,
      text:
        Math.abs(cmp.tyreOuter) < 1 && Math.abs(cmp.rimOuter) < 1
          ? 'Unverändert'
          : `Reifen steht ${nf(Math.abs(cmp.tyreOuter))} mm ${cmp.tyreOuter > 0 ? 'weiter heraus' : 'weiter innen'}, Felge ${nf(Math.abs(cmp.rimOuter))} mm · Rest ${nf(cmp.left.fender)} mm`,
    },
    {
      key: 'well',
      label: 'Radhaus',
      status: cmp.status.wheelWell,
      text: Math.abs(cmp.radial) < 1 ? 'Praktisch gleich' : `Rad oben ${nf(Math.abs(cmp.radial))} mm ${cmp.radial > 0 ? 'näher am Radhaus' : 'mehr Luft'} · Rest ${nf(cmp.left.wheelWell)} mm`,
    },
    {
      key: 'brakes',
      label: 'Bremse',
      status: cmp.status.brakes,
      text:
        cmp.status.brakes === 'bad'
          ? 'Kleinere Felge – prüfen, ob sie über Bremsscheibe und Sattel passt'
          : cmp.status.brakes === 'ok'
            ? 'Mehr oder gleich viel Platz als beim Serienrad'
            : cmp.status.brakes === 'warn'
              ? 'Höhere ET – Speichen rücken näher an den Bremssattel, Freigang prüfen'
              : 'Gleich wie Serienrad',
    },
    {
      key: 'scrub',
      label: 'Lenkrollradius',
      status: Math.abs(cmp.scrubChange) < 1 ? 'same' : Math.abs(cmp.scrubChange) <= 10 ? 'ok' : 'warn',
      text:
        Math.abs(cmp.scrubChange) < 1
          ? 'Unverändert'
          : `${cmp.scrubChange > 0 ? 'Positiver' : 'Negativer'} um ca. ${nf(Math.abs(cmp.scrubChange))} mm${Math.abs(cmp.scrubChange) > 10 ? ' – spürbar in der Lenkung (Spurrillen, Bremsen)' : ' – kaum spürbar'}`,
    },
  ];
  return (
    <article className="min-w-0 rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4">
      <h3 className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-[#16171A]">
        <span className="h-3 w-3 rounded-full" style={{ background: TONES[idx] }} />
        {NAMES[idx]}: {sizeText(wheel)} · {jText(wheel.rimWidth)} ET{wheel.et}
      </h3>
      <ul className="mt-3 flex flex-col gap-1.5">
        {rows.map(r => (
          <li key={r.key} className="flex items-start gap-2.5">
            <span className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${STATUS_STYLE[r.status].cls}`}>
              {STATUS_STYLE[r.status].icon}
            </span>
            <p className="min-w-0 text-[13.5px] leading-snug text-[#404042]">
              <b className="text-[#16171A]">{r.label}:</b> {r.text}
            </p>
          </li>
        ))}
      </ul>
      {price ? (
        <Link
          href={`/reifen/${slugOf(wheel)}`}
          className="mt-4 flex items-center justify-between gap-2 rounded-[12px] bg-primary-100 px-4 py-3 text-[14px] font-semibold !text-mono-0"
        >
          <span className="!text-mono-0">
            {nf(price.count)} Reifen in {sizeText(wheel)} vergleichen · ab {nf(price.minPrice, 2)} €
          </span>
          <ArrowRight size={16} className="shrink-0 !text-mono-0" />
        </Link>
      ) : null}
    </article>
  );
}

/* ---------- plus / minus size grid ---------- */
function SizeGrid({
  base,
  selected,
  prices,
  onPick,
}: {
  base: Wheel;
  selected: Wheel[];
  prices: Record<string, SizePrice>;
  onPick: (c: SizeCell) => void;
}) {
  const [tol, setTol] = useState(3);
  const rows = useMemo(() => alternativeSizes(base, tol), [base, tol]);
  const stepName = (s: number) => (s === 0 ? 'gleiche Felge' : s > 0 ? `+${s} Zoll` : `${s} Zoll`);
  const isSel = (c: SizeCell) => selected.findIndex(w => w.width === c.width && w.height === c.height && w.diameter === c.diameter);
  return (
    <section className="min-w-0 rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold text-[#16171A]">Alternative Größen für {sizeText(base)}</h2>
          <p className="mt-1 text-[13px] text-[#6B6E76]">
            Gleicher Raddurchmesser (±{tol} %), kleinere und größere Felgen. Antippen übernimmt die Größe als Rad B.
          </p>
        </div>
        <div className="flex gap-1 rounded-full bg-[#F2F4F8] p-1 text-[13px]">
          {[2, 3].map(t => (
            <button key={t} type="button" onClick={() => setTol(t)} className={`rounded-full px-3 py-1 font-semibold ${tol === t ? 'bg-mono-0 shadow-sm' : 'text-[#5C6370]'}`}>
              ±{t} %
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[12px] text-[#404042]">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border-2 border-[#16171A]" /> Serie</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#D1FADF]" /> empfohlen (±1,5 %)</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#F2F4F8]" /> möglich</span>
        <span className="inline-flex items-center gap-1.5"><span className="font-semibold text-primary-100">ab €</span> bei Reifexa im Preisvergleich</span>
      </div>
      <div className="mt-4 flex flex-col gap-4">
        {rows.map(row => (
          <div key={row.diameter}>
            <p className="mb-1.5 text-[13px] font-semibold text-[#16171A]">
              R{row.diameter} <span className="font-medium text-[#6B6E76]">· {stepName(row.step)}</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {row.cells.map(c => {
                const p = prices[slugOf(c)];
                const sel = isSel(c);
                return (
                  <button
                    key={`${c.width}-${c.height}`}
                    type="button"
                    onClick={() => onPick(c)}
                    className={`relative min-w-[104px] rounded-[10px] px-2.5 py-1.5 text-left transition-shadow hover:shadow-md ${
                      c.kind === 'oe' ? 'border-2 border-[#16171A] bg-mono-0' : c.kind === 'recommended' ? 'bg-[#D1FADF]' : 'bg-[#F2F4F8]'
                    } ${sel > 0 ? 'ring-2 ring-offset-1' : ''}`}
                    style={sel > 0 ? { ['--tw-ring-color' as string]: TONES[sel] } : undefined}
                    aria-label={`${sizeText(c)} übernehmen`}
                  >
                    <span className="block text-[13px] font-semibold tabular-nums text-[#16171A]">
                      {c.width}/{c.height}
                    </span>
                    <span className="block text-[11px] tabular-nums text-[#5C6370]">
                      {jText(c.rimWidth)} · {c.kind === 'oe' ? 'Serie' : signed(c.deltaPct, 1, ' %')}
                    </span>
                    {p ? <span className="block text-[11px] font-semibold tabular-nums text-primary-100">ab {nf(p.minPrice, 2)} €</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- comparison table ---------- */
function CompareTable({ wheels }: { wheels: Wheel[] }) {
  const geos = wheels.map(wheelGeometry);
  const base = geos[0];
  const pct = (v: number, b: number) => (b ? ((v - b) / b) * 100 : 0);
  type Row = { label: string; get: (i: number) => number; fmt: (v: number) => string; delta?: boolean };
  const sections: { title: string; rows: Row[] }[] = [
    {
      title: 'Felge',
      rows: [
        { label: 'Durchmesser', get: i => geos[i].rimDiameter, fmt: v => `${nf(v)} mm`, delta: true },
        { label: 'Breite', get: i => geos[i].rimWidthMm, fmt: v => `${nf(v)} mm`, delta: true },
        { label: 'Einpresstiefe (ET)', get: i => wheels[i].et, fmt: v => `${nf(v)} mm` },
        { label: 'Spurplatte', get: i => wheels[i].spacer, fmt: v => (v ? `${nf(v)} mm` : '–') },
        { label: 'ET effektiv', get: i => geos[i].etEff, fmt: v => `${nf(v)} mm` },
        { label: 'Backspace (Nabe → Felgeninnenkante)', get: i => geos[i].backspace, fmt: v => `${nf(v, 1)} mm` },
      ],
    },
    {
      title: 'Reifen',
      rows: [
        { label: 'Reifenbreite', get: i => wheels[i].width, fmt: v => `${nf(v)} mm`, delta: true },
        { label: 'Flankenhöhe', get: i => geos[i].sidewall, fmt: v => `${nf(v)} mm`, delta: true },
        { label: 'Raddurchmesser', get: i => geos[i].outer, fmt: v => `${nf(v)} mm`, delta: true },
        { label: 'Abrollumfang', get: i => geos[i].circumference, fmt: v => `${nf(v)} mm`, delta: true },
        { label: 'Umdrehungen pro km', get: i => geos[i].revsPerKm, fmt: v => nf(v), delta: true },
      ],
    },
    {
      title: 'Tacho (Serienrad = korrekt)',
      rows: [50, 100, 130].map(s => ({
        label: `Tacho zeigt ${s} km/h`,
        get: (i: number) => (s * geos[i].outer) / base.outer,
        fmt: (v: number) => `${nf(v, 1)} km/h`,
      })),
    },
  ];
  return (
    <section className="min-w-0 rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-5">
      <h2 className="text-[20px] font-semibold text-[#16171A]">Vergleichstabelle</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] text-[13.5px]">
          <thead>
            <tr className="text-left">
              <th className="py-2 pr-3 font-medium text-[#6B6E76]" />
              {wheels.map((w, i) => (
                <th key={i} className="py-2 pr-3 align-bottom">
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: TONES[i] }}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: TONES[i] }} /> {NAMES[i]}
                  </span>
                  <span className="block font-semibold tabular-nums text-[#16171A]">{sizeText(w)}</span>
                  <span className="block text-[12px] font-medium tabular-nums text-[#6B6E76]">
                    {jText(w.rimWidth)} ET{w.et}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sections.map(sec => (
              <SectionRows key={sec.title} title={sec.title} rows={sec.rows} count={wheels.length} pct={pct} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SectionRows({
  title,
  rows,
  count,
  pct,
}: {
  title: string;
  rows: { label: string; get: (i: number) => number; fmt: (v: number) => string; delta?: boolean }[];
  count: number;
  pct: (v: number, b: number) => number;
}) {
  return (
    <>
      <tr>
        <td colSpan={count + 1} className="bg-[#F6F8FC] px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#5C6370]">
          {title}
        </td>
      </tr>
      {rows.map(r => (
        <tr key={r.label} className="border-b border-[#F0F1F5]">
          <td className="py-2 pr-3 text-[#404042]">{r.label}</td>
          {Array.from({ length: count }, (_, i) => {
            const v = r.get(i);
            const d = r.delta && i > 0 ? pct(v, r.get(0)) : 0;
            return (
              <td key={i} className="py-2 pr-3 font-semibold tabular-nums text-[#16171A]">
                {r.fmt(v)}
                {r.delta && i > 0 && Math.abs(d) >= 0.05 ? (
                  <span className="ml-1.5 text-[11px] font-semibold text-[#6B6E76]">
                    {d > 0 ? '↑' : '↓'} {nf(Math.abs(d), 1)} %
                  </span>
                ) : null}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}

/* ---------- main ---------- */
/** `compact` (inside articles): two wheels, drawing and fit check only – the full tool lives on /felgenrechner. */
export default function WheelFitmentCalculator({ prices = {}, compact = false }: { prices?: Record<string, SizePrice>; compact?: boolean }) {
  const [wheels, setWheels] = useState<Wheel[]>(DEFAULTS);
  const [clearance, setClearance] = useState<ClearanceInput>(DEFAULT_CLEARANCE);
  const [showClearance, setShowClearance] = useState(false);
  const [copied, setCopied] = useState(false);

  // Restore a shared setup from ?r=… once on mount.
  useEffect(() => {
    if (compact) return;
    try {
      const fromUrl = decode(new URLSearchParams(window.location.search).get('r'));
      if (fromUrl) setWheels(fromUrl);
    } catch {
      /* ignore */
    }
  }, [compact]);

  // Keep the URL shareable without adding history entries.
  useEffect(() => {
    if (compact) return; // article URLs stay clean
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('r', encode(wheels));
      window.history.replaceState(null, '', url.toString());
    } catch {
      /* ignore */
    }
  }, [wheels, compact]);

  const setWheel = (i: number, w: Wheel) => setWheels(prev => prev.map((x, j) => (j === i ? w : x)));
  const comparisons = wheels.slice(1).map(w => compareWheels(wheels[0], w, clearance));

  const pick = (c: SizeCell) =>
    setWheels(prev => {
      const next = [...prev];
      next[1] = { ...prev[1], width: c.width, height: c.height, diameter: c.diameter, rimWidth: c.rimWidth, et: prev[0].et };
      return next;
    });

  async function share() {
    try {
      const url = window.location.href;
      if (navigator.share) await navigator.share({ title: 'Felgenrechner – Reifexa', url });
      else await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className={`grid gap-3 md:grid-cols-2 ${compact ? '' : 'xl:grid-cols-3'}`}>
        {wheels.map((w, i) => (
          <WheelCard
            key={i}
            idx={i}
            wheel={w}
            onChange={nw => setWheel(i, nw)}
            onRemove={i === 2 ? () => setWheels(prev => prev.slice(0, 2)) : undefined}
          />
        ))}
        {!compact && wheels.length < 3 ? (
          <button
            type="button"
            onClick={() => setWheels(prev => [...prev, { ...prev[1] }])}
            className="flex min-h-[120px] items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-[#D5DAE5] text-[15px] font-semibold text-[#404042] hover:border-primary-100 hover:text-primary-100"
          >
            <Plus size={18} /> Rad C zum Vergleich hinzufügen
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowClearance(v => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#F2F4F8] px-3.5 py-2 text-[13.5px] font-semibold text-[#16171A]"
          aria-expanded={showClearance}
        >
          Abstände am Fahrzeug {showClearance ? 'ausblenden' : 'anpassen'}
          <ChevronDown size={15} className={showClearance ? 'rotate-180' : ''} />
        </button>
        {wheels.some(w => w.spacer) ? (
          <button
            type="button"
            onClick={() => setWheels(prev => prev.map(w => ({ ...w, spacer: 0 })))}
            className="rounded-full bg-[#F2F4F8] px-3.5 py-2 text-[13.5px] font-semibold text-[#16171A]"
          >
            Spurplatten entfernen
          </button>
        ) : null}
        {compact ? (
          <Link href={`/felgenrechner?r=${encode(wheels)}`} className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary-100 px-3.5 py-2 text-[13.5px] font-semibold !text-mono-0 no-underline">
            Alle Details im Felgenrechner <ArrowRight size={15} />
          </Link>
        ) : (
          <button type="button" onClick={share} className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#F2F4F8] px-3.5 py-2 text-[13.5px] font-semibold text-[#16171A]">
            <Share2 size={15} /> {copied ? 'Link kopiert' : 'Ergebnis teilen'}
          </button>
        )}
      </div>

      {showClearance ? (
        <div className="rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4">
          <p className="text-[13px] text-[#6B6E76]">
            Gemessener Platz beim Serienrad (ohne Spurplatte). Ohne Messung rechnen wir mit typischen Werten.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            {(
              [
                ['fender', 'Platz zum Kotflügel', [10, 20, 30, 40, 50, 60, 80]],
                ['wheelWell', 'Platz zum Radhaus', [10, 15, 20, 30, 40, 50]],
                ['suspension', 'Platz zum Federbein', [5, 10, 15, 20, 30, 40, 50, 60]],
                ['scrub', 'Lenkrollradius Serie', [-20, -10, -5, 0, 5, 10, 20, 30, 40, 50]],
              ] as const
            ).map(([key, label, opts]) => (
              <Field key={key} label={label}>
                <NumSelect value={clearance[key]} options={[...opts]} onChange={v => setClearance(c => ({ ...c, [key]: v }))} fmt={n => `${n} mm`} />
              </Field>
            ))}
          </div>
        </div>
      ) : null}

      <div className={`grid gap-3 ${compact ? '' : 'lg:grid-cols-[1.15fr_1fr]'}`}>
        <section className="min-w-0 rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-5">
          <h2 className="text-[20px] font-semibold text-[#16171A]">So sitzt das Rad im Radkasten</h2>
          <p className="mb-3 mt-1 text-[13px] text-[#6B6E76]">
            Maßstäblicher Schnitt durch die obere Radhälfte. Gestrichelt: Serienrad.
          </p>
          <CrossSection wheels={wheels} clearance={clearance} />
        </section>
        <div className="flex min-w-0 flex-col gap-3">
          {comparisons.map((c, i) => (
            <FitCheck key={i} idx={i + 1} wheel={wheels[i + 1]} cmp={c} price={prices[slugOf(wheels[i + 1])]} />
          ))}
        </div>
      </div>

      {compact ? null : <SizeGrid base={wheels[0]} selected={wheels} prices={prices} onPick={pick} />}

      {compact ? null : <CompareTable wheels={wheels} />}

      {(compact ? [] : wheels.slice(1)).map((w, i) => {
        const effects = sizeChangeEffects(wheels[0], w);
        if (!effects.length) return null;
        return (
          <section key={i} className="min-w-0 rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-5">
            <h2 className="text-[20px] font-semibold text-[#16171A]">
              Was sich mit {sizeText(w)} ändert <span className="text-[14px] font-medium" style={{ color: TONES[i + 1] }}>({NAMES[i + 1]})</span>
            </h2>
            <ul className="mt-3 grid gap-2 md:grid-cols-2">
              {effects.map(e => (
                <li key={e.key} className="flex gap-2.5 rounded-[12px] bg-[#F7F8FB] p-3">
                  <span
                    className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                      e.dir === 'better' ? 'bg-[#ECFDF3] text-[#067647]' : e.dir === 'worse' ? 'bg-[#FEF3F2] text-[#B42318]' : 'bg-[#F2F4F8]'
                    }`}
                  >
                    {e.dir === 'better' ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                  </span>
                  <p className="text-[13.5px] leading-snug text-[#404042]">
                    <b className="text-[#16171A]">{e.label}:</b> {e.text}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <p className="rounded-[14px] bg-[#FFFAEB] px-4 py-3 text-[13px] leading-relaxed text-[#7A4B00]">
        <b>Hinweis:</b> Alle Werte sind rechnerische Schätzungen aus Nennmaßen, keine Freigabe. In Deutschland gilt: Rad-Reifen-Kombinationen
        müssen in der Zulassungsbescheinigung/CoC stehen oder durch ABE, Teilegutachten bzw. Einzelabnahme (TÜV/DEKRA) abgedeckt sein.
        Spurplatten brauchen ein Gutachten und müssen meist eingetragen werden.
      </p>
    </div>
  );
}
