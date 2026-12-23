'use client';

import { useEffect, useRef, useState } from 'react';
import { chartGeometry, longDate, num, shortDay, INDEX_SEASONS, type PriceIndex } from '@/libs/priceIndex';

/** Index lines per season. Move or tap for all values of a week, arrow keys work too. */
export default function PriceIndexChart({ index }: { index: PriceIndex }) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(900);
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const small = W < 620;
  const H = small ? 270 : 360;
  const pad = { l: 38, r: small ? 14 : 176, t: 14, b: 30 };
  const g = chartGeometry(index, W, H, pad);
  const weeks = index.weeks;
  const week = i == null ? null : weeks[i];
  const pick = (clientX: number) => {
    const left = box.current?.getBoundingClientRect().left ?? 0;
    const x = clientX - left;
    let best = 0;
    weeks.forEach((w, k) => { if (Math.abs(g.x(w.day) - x) < Math.abs(g.x(weeks[best].day) - x)) best = k; });
    setI(best);
  };
  const ticks = small ? g.ticks.filter((_, k) => (g.ticks.length - 1 - k) % 2 === 0) : g.ticks;
  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-[#16171A]" aria-label="Legende">
        {g.lines.map(l => (
          <li key={l.name} className="flex items-center gap-2">
            <span className="h-[3px] w-5 rounded-full" style={{ background: l.color }} /> {l.name}{small ? <b className="tabular-nums">{num(l.end.v)}</b> : null}
          </li>
        ))}
      </ul>
      <div
        ref={box}
        className="relative touch-pan-y rounded-[8px] focus-visible:outline-2 focus-visible:outline-primary-100"
        tabIndex={0}
        role="img"
        aria-label={`Preisindex von ${longDate(weeks[0].day)} bis ${longDate(weeks[weeks.length - 1].day)}: ${g.lines.map(l => `${l.name} ${num(l.end.v)}`).join(', ')}. Alle Werte stehen in der Tabelle darunter.`}
        onPointerMove={e => pick(e.clientX)}
        onPointerDown={e => pick(e.clientX)}
        onPointerLeave={e => { if (e.pointerType === 'mouse') setI(null); }}
        onBlur={() => setI(null)}
        onKeyDown={e => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          setI(k => Math.min(weeks.length - 1, Math.max(0, (k ?? weeks.length) + (e.key === 'ArrowLeft' ? -1 : 1))));
        }}
      >
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block max-w-full" aria-hidden>
          {g.grid.map(v => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={g.y(v)} y2={g.y(v)} stroke={v === 100 ? '#9AA0AE' : '#EBEEF4'} />
              <text x={pad.l - 8} y={g.y(v) + 4} textAnchor="end" fontSize="12" fill="#5A5B61">{v}</text>
            </g>
          ))}
          {ticks.map((t, k) => <text key={t.day} x={t.x} y={H - 8} textAnchor={k === ticks.length - 1 && small ? 'end' : 'middle'} fontSize="12" fill="#5A5B61">{shortDay(t.day)}</text>)}
          {week ? <line x1={g.x(week.day)} x2={g.x(week.day)} y1={pad.t} y2={H - pad.b} stroke="#16171A" strokeOpacity="0.35" /> : null}
          {g.lines.map(l => (
            <g key={l.name}>
              <polyline fill="none" stroke={l.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={l.pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} />
              <circle cx={l.end.x} cy={l.end.y} r="4.5" fill={l.color} stroke="#fff" strokeWidth="2" />
              {week && week.values[l.name] != null ? <circle cx={g.x(week.day)} cy={g.y(week.values[l.name] as number)} r="5" fill={l.color} stroke="#fff" strokeWidth="2" /> : null}
              {small ? null : <text x={W - pad.r + 12} y={l.labelY + 4} fontSize="13" fontWeight="600" fill="#16171A">{l.name} {num(l.end.v)}</text>}
            </g>
          ))}
        </svg>
        {week ? (
          <div
            className="pointer-events-none absolute top-1 z-10 w-[214px] rounded-[10px] border border-[#E4E7EE] bg-white px-3 py-2 text-[13px] shadow-[0_8px_24px_-10px_rgba(16,24,40,0.35)]"
            style={{ left: Math.min(Math.max(0, g.x(week.day) > W / 2 ? g.x(week.day) - 226 : g.x(week.day) + 12), Math.max(0, W - 216)) }}
          >
            <p className="mb-1 !text-[12px] text-[#5A5B61]">{longDate(week.day)}{week.final ? '' : ' (vorläufig)'}</p>
            {INDEX_SEASONS.filter(s => week.values[s.name] != null).map(s => (
              <p key={s.name} className="flex items-center gap-2 !text-[13px] !leading-[19px]">
                <span className="h-[3px] w-3.5 shrink-0 rounded-full" style={{ background: s.color }} />
                <b className="tabular-nums text-[#16171A]">{num(week.values[s.name] as number)}</b>
                <span className="text-[#5A5B61]">{s.name}</span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
