/** Weekly tyre price index (API: /api/products/price-index, method: backend src/api/product/priceIndex.js). */
const API = (process.env.NEXT_PUBLIC_API_URL || 'https://api.reifexa.de').replace(/\/$/, '');

export type Season = 'Winterreifen' | 'Sommerreifen' | 'Ganzjahresreifen';
export type IndexWeek = { day: string; final: boolean; values: Record<Season, number | null>; tyres: Record<Season, number> };
export type IndexSize = { size: string; season: Season; tyres: number; from: number; median: number; change28: number | null };
export type PriceIndex = { day: string; tyres: number; weeks: IndexWeek[]; sizes: IndexSize[]; updated_at?: string };

/** Fixed colour per season, checked for colour-blind readers. */
export const INDEX_SEASONS: { name: Season; color: string }[] = [
  { name: 'Winterreifen', color: '#2F5BEA' },
  { name: 'Sommerreifen', color: '#D9730D' },
  { name: 'Ganzjahresreifen', color: '#8B3FC7' },
];

export async function fetchPriceIndex(): Promise<PriceIndex | null> {
  try {
    const res = await fetch(`${API}/api/products/price-index`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = (await res.json()) as PriceIndex;
    const weeks = (data?.weeks || []).filter(w => INDEX_SEASONS.some(s => w.values?.[s.name] != null));
    return weeks.length >= 3 ? { ...data, weeks, sizes: data.sizes || [] } : null;
  } catch {
    return null;
  }
}

/** Deterministic German formats (server and browser give the same text). */
export const num = (n: number, k = 1) => n.toFixed(k).replace('.', ',');
export const signed = (n: number) => (Math.abs(n) < 0.05 ? '0,0 %' : `${n > 0 ? '+' : '−'}${num(Math.abs(n))} %`);
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const longDate = (day: string) => { const [y, m, d] = day.split('-').map(Number); return `${d}. ${MONTHS[m - 1]} ${y}`; };
export const monthYear = (day: string) => { const [y, m] = day.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
export const shortDay = (day: string) => { const [, m, d] = day.split('-').map(Number); return `${d}.${m}.`; };

export type SeasonFacts = { season: Season; value: number; sinceStart: number; month: number | null; low: IndexWeek; start: string };

export function seasonFacts(index: PriceIndex, season: Season): SeasonFacts | null {
  const list = index.weeks.filter(w => w.values[season] != null);
  if (list.length < 2) return null;
  const v = (w: IndexWeek) => w.values[season] as number;
  const last = list[list.length - 1];
  // exactly four finished weeks: this number is quoted by others and must not move during the week
  const done = list.filter(w => w.final);
  const end = done[done.length - 1];
  const before = done[done.length - 5];
  return {
    season,
    value: v(last),
    sinceStart: (v(last) / v(list[0]) - 1) * 100,
    month: before ? (v(end) / v(before) - 1) * 100 : null,
    low: list.reduce((a, b) => (v(b) < v(a) ? b : a)),
    start: list[0].day,
  };
}

export const direction = (pct: number) => (pct <= -0.5 ? 'gesunken' : pct >= 0.5 ? 'gestiegen' : 'fast unverändert');

/** Two or three sentences with today's numbers, for the page, the press box and llms.txt. */
export function pressText(index: PriceIndex): string {
  const facts = INDEX_SEASONS.map(s => seasonFacts(index, s.name)).filter((f): f is SeasonFacts => !!f && f.month != null);
  const source = `Reifen-Preisindex von Reifexa.de`;
  const size = `Er vergleicht die günstigsten Online-Preise von ${index.tyres.toLocaleString('de-DE')} Autoreifen.`;
  if (!facts.length) return `Der ${source} zeigt jede Woche, wie sich Reifenpreise entwickeln. ${size}`;
  const parts = facts.map((f, i) => {
    const m = f.month as number;
    const change = Math.abs(m) < 0.05 ? 'genauso teuer wie' : `${num(Math.abs(m))} Prozent ${m < 0 ? 'günstiger' : 'teurer'} als`;
    return i === 0 ? `${f.season} sind im Schnitt ${change} vor vier Wochen` : `${f.season} ${change.replace(/ (?:als|wie)$/, '')}`;
  });
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} und ${parts[parts.length - 1]}` : parts[0];
  return `${list}. Das zeigt der ${source}, Stand ${longDate(finishedDay(index))}. ${size}`;
}

/** Last day of the last finished week: the date of all quoted changes. */
export function finishedDay(index: PriceIndex): string {
  return index.weeks.filter(w => w.final).pop()?.day ?? index.day;
}

/** Chart geometry, shared by the page and the downloadable graphic. */
export function chartGeometry(index: PriceIndex, W: number, H: number, pad: { l: number; r: number; t: number; b: number }) {
  const all = index.weeks.flatMap(w => INDEX_SEASONS.map(s => w.values[s.name])).filter((v): v is number => v != null);
  const step = Math.max(...all) - Math.min(...all) > 12 ? 5 : 2;
  const lo = Math.floor((Math.min(...all) - 0.5) / step) * step;
  const hi = Math.ceil((Math.max(...all) + 0.5) / step) * step;
  const time = (d: string) => new Date(`${d}T12:00:00Z`).getTime();
  const t0 = time(index.weeks[0].day), t1 = time(index.weeks[index.weeks.length - 1].day);
  const x = (day: string) => pad.l + ((time(day) - t0) / Math.max(1, t1 - t0)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + ((hi - v) / (hi - lo)) * (H - pad.t - pad.b);
  const grid: number[] = [];
  for (let v = lo; v <= hi; v += step) grid.push(v);
  const lines = INDEX_SEASONS.map(s => {
    const pts = index.weeks.filter(w => w.values[s.name] != null).map(w => ({ day: w.day, v: w.values[s.name] as number, x: x(w.day), y: y(w.values[s.name] as number) }));
    return { ...s, pts, end: pts[pts.length - 1], labelY: pts.length ? pts[pts.length - 1].y : 0 };
  }).filter(l => l.pts.length > 1);
  // end labels never overlap, and stay inside the chart
  const sorted = [...lines].sort((a, b) => a.labelY - b.labelY);
  for (let i = 1; i < sorted.length; i++) sorted[i].labelY = Math.max(sorted[i].labelY, sorted[i - 1].labelY + 17);
  const over = sorted.length ? sorted[sorted.length - 1].labelY - (H - pad.b) : 0;
  if (over > 0) sorted.forEach(l => { l.labelY -= over; });
  // at most 6 dates on the axis
  const every = Math.ceil(index.weeks.length / 6);
  const ticks = index.weeks.filter((_, i) => (index.weeks.length - 1 - i) % every === 0).map(w => ({ day: w.day, x: x(w.day) }));
  return { grid, lines, ticks, x, y };
}

/** Standalone graphic for press and blogs, with title and source. */
export function indexSvg(index: PriceIndex): string {
  const W = 1200, H = 675;
  const g = chartGeometry(index, W, H, { l: 70, r: 275, t: 130, b: 95 });
  const last = index.weeks[index.weeks.length - 1];
  const font = 'font-family="Arial, Helvetica, sans-serif"';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>` +
    `<text x="40" y="58" ${font} font-size="34" font-weight="700" fill="#16171A">So entwickeln sich die Reifenpreise</text>` +
    `<text x="40" y="92" ${font} font-size="20" fill="#404042">Günstigste Online-Preise in Deutschland, ${longDate(index.weeks[0].day)} = 100</text>` +
    g.grid.map(v => `<line x1="70" x2="${W - 275}" y1="${g.y(v)}" y2="${g.y(v)}" stroke="${v === 100 ? '#9AA0AE' : '#E6E9F0'}"/><text x="58" y="${g.y(v) + 6}" text-anchor="end" ${font} font-size="17" fill="#5A5B61">${v}</text>`).join('') +
    g.ticks.map(t => `<text x="${t.x}" y="${H - 62}" text-anchor="middle" ${font} font-size="17" fill="#5A5B61">${shortDay(t.day)}</text>`).join('') +
    g.lines.map(l => `<polyline fill="none" stroke="${l.color}" stroke-width="4" stroke-linejoin="round" points="${l.pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}"/><circle cx="${l.end.x}" cy="${l.end.y}" r="6" fill="${l.color}" stroke="#fff" stroke-width="2"/>`).join('') +
    endLabels(g.lines, W - 261, 26, 19) +
    `<text x="40" y="${H - 22}" ${font} font-size="17" fill="#404042">Quelle: Reifexa.de/reifen-preisindex, Stand ${longDate(last.day)}, ${index.tyres.toLocaleString('de-DE')} Autoreifen</text></svg>`;
}
function endLabels(lines: ReturnType<typeof chartGeometry>['lines'], x: number, gap: number, size: number) {
  let prev = -Infinity;
  return [...lines].sort((a, b) => a.end.y - b.end.y).map(l => {
    const y = Math.max(l.end.y, prev + gap);
    prev = y;
    return `<rect x="${x}" y="${y - 2}" width="14" height="4" rx="2" fill="${l.color}"/><text x="${x + 22}" y="${y + 6}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="700" fill="#16171A">${l.name} ${num(l.end.v)}</text>`;
  }).join('');
}

export function indexCsv(index: PriceIndex): string {
  const rows = [['Datum', ...INDEX_SEASONS.map(s => s.name), 'Woche abgeschlossen'], ...index.weeks.map(w => [w.day, ...INDEX_SEASONS.map(s => (w.values[s.name] == null ? '' : num(w.values[s.name] as number))), w.final ? 'ja' : 'nein'])];
  return `\uFEFF${rows.map(r => r.join(';')).join('\r\n')}\r\n`;
}
