/**
 * Lowest price per day for a wheel (from the daily import). Server-safe SVG:
 * step line, first/last/min labels, nothing until there are 2+ days of data.
 */
import { formatEuro } from '@/libs/money';

const fmtDay = (d: string) => {
  const [, m, day] = d.split('-');
  return `${Number(day)}.${Number(m)}.`;
};

export default function WheelPriceChart({ points, current }: { points?: [string, number][] | null; current: number }) {
  const pts = (points || []).filter(p => Array.isArray(p) && p[1] > 0);
  if (pts.length < 2) {
    return (
      <p className="text-[14px] text-[#5B5D63]">
        Die Preisentwicklung wird täglich erfasst – der Verlauf erscheint hier, sobald mehrere Tage vorliegen. Aktueller Bestpreis: <b>{formatEuro(current)}</b>.
      </p>
    );
  }
  const W = 720, H = 220, L = 56, R = 16, T = 16, B = 30;
  const prices = pts.map(p => p[1]);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const pad = Math.max((hi - lo) * 0.15, hi * 0.02);
  const y0 = lo - pad, y1 = hi + pad;
  const x = (i: number) => L + (i * (W - L - R)) / (pts.length - 1);
  const y = (v: number) => T + ((y1 - v) / (y1 - y0)) * (H - T - B);
  let d = `M${x(0)},${y(prices[0])}`;
  for (let i = 1; i < pts.length; i++) d += ` H${x(i)} V${y(prices[i])}`;
  const first = prices[0], last = prices[prices.length - 1];
  const change = first ? ((last - first) / first) * 100 : 0;
  const minI = prices.indexOf(lo);
  const color = change < -0.5 ? '#1F8A3B' : change > 0.5 ? '#D33A3A' : '#3A64F6';
  return (
    <div>
      <p className="mb-2 text-[14px] text-[#404042]">
        {pts.length} Tage: {change < -0.5 ? `↓ ${Math.abs(change).toFixed(1).replace('.', ',')} % günstiger` : change > 0.5 ? `↑ ${change.toFixed(1).replace('.', ',')} % teurer` : 'Preis stabil'} · Tiefstpreis{' '}
        <b>{formatEuro(lo)}</b> am {fmtDay(pts[minI][0])}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Preisverlauf, aktuell ${formatEuro(last)}`}>
        {[y0 + (y1 - y0) * 0.25, y0 + (y1 - y0) * 0.75].map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#EEF0F4" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6B6E76">{formatEuro(v)}</text>
          </g>
        ))}
        <path d={d} fill="none" stroke={color} strokeWidth="2.5" />
        <circle cx={x(pts.length - 1)} cy={y(last)} r="4" fill={color} />
        <circle cx={x(minI)} cy={y(lo)} r="3.5" fill="#1F8A3B" />
        <text x={L} y={H - 8} fontSize="11" fill="#6B6E76">{fmtDay(pts[0][0])}</text>
        <text x={W - R} y={H - 8} fontSize="11" fill="#6B6E76" textAnchor="end">{fmtDay(pts[pts.length - 1][0])}</text>
      </svg>
    </div>
  );
}
