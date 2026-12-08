'use client';

import { useState } from 'react';
import Link from 'next/link';

/**
 * Bremsweg-Rechner Winter: Reaktionsweg + Bremsweg je Straße, Reifenart und Profil.
 *
 * Bremsweg = v² / (2 · µ · g) with typical friction values (Richtwerte) per
 * road surface and tyre type. Calibrated to published measurements:
 *  - Snow: summer tyres need about twice the distance of winter tyres
 *    (Continental test, reported by AUTO BILD) → µ summer = ½ µ winter.
 *  - Tread depth (ADAC, 185/65 R15 winter tyres, new ≈ 8 mm):
 *      snow braking +12,4 % at 4 mm, +20,5 % at 2 mm;
 *      wet braking barely changed at 4 mm, +17 % at 2 mm.
 *    Ice was not measured by ADAC; the snow values are used.
 * Reaction time 1 s (Fahrschule standard).
 */
type Road = 'dry' | 'wet' | 'snow' | 'ice';
type Tyre = 'winter' | 'allseason' | 'summer';

const G = 9.81;
// Calibrated: winter tyre on snow ≈ 31 m braking from 50 km/h (Continental
// test via AUTO BILD), summer tyre about twice that.
const MU: Record<Road, Record<Tyre, number>> = {
  dry: { winter: 0.8, allseason: 0.85, summer: 0.9 },
  wet: { winter: 0.6, allseason: 0.62, summer: 0.65 },
  snow: { winter: 0.32, allseason: 0.28, summer: 0.16 },
  ice: { winter: 0.12, allseason: 0.1, summer: 0.08 },
};
const ROADS: { key: Road; label: string }[] = [
  { key: 'dry', label: 'Trocken' },
  { key: 'wet', label: 'Nass' },
  { key: 'snow', label: 'Schnee' },
  { key: 'ice', label: 'Eis' },
];
const TYRES: { key: Tyre; label: string }[] = [
  { key: 'winter', label: 'Winterreifen' },
  { key: 'allseason', label: 'Ganzjahresreifen' },
  { key: 'summer', label: 'Sommerreifen' },
];
const TREADS = [8, 6, 4, 3, 2] as const;

/** Extra braking distance from worn tread (ADAC measurements, interpolated). */
function treadFactor(road: Road, mm: number) {
  const pts: Record<Road, [number, number][]> = {
    dry: [[8, 1], [2, 1]],
    wet: [[8, 1], [4, 1.0], [2, 1.17]],
    snow: [[8, 1], [4, 1.124], [2, 1.205]],
    ice: [[8, 1], [4, 1.124], [2, 1.205]],
  };
  const list = pts[road];
  for (let i = 0; i < list.length - 1; i++) {
    const [a, fa] = list[i];
    const [b, fb] = list[i + 1];
    if (mm <= a && mm >= b) return fa + ((a - mm) / (a - b)) * (fb - fa);
  }
  return mm > 8 ? 1 : list[list.length - 1][1];
}

function distances(speed: number, road: Road, tyre: Tyre, tread: number) {
  const v = speed / 3.6;
  const reaction = v * 1;
  const braking = ((v * v) / (2 * MU[road][tyre] * G)) * treadFactor(road, tread);
  return { reaction, braking, total: reaction + braking };
}

const m = (n: number) => `${Math.round(n)} m`;

export default function BrakingDistanceCalculator() {
  const [speed, setSpeed] = useState(50);
  const [road, setRoad] = useState<Road>('snow');
  const [tyre, setTyre] = useState<Tyre>('winter');
  const [tread, setTread] = useState<number>(6);

  const mine = distances(speed, road, tyre, tread);
  const rows = TYRES.map(t => ({ ...t, d: distances(speed, road, t.key, tread) }));
  const newWinter = distances(speed, road, 'winter', 8);
  const max = Math.max(...rows.map(r => r.d.total), newWinter.total);
  const extra = mine.total - newWinter.total;
  const warn = (road === 'snow' || road === 'ice') && (tyre === 'summer' || tread < 4);

  const pill = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1 transition ${active ? 'bg-primary-100 text-white ring-primary-100' : 'bg-white text-[#2B2D33] ring-[#E4E7F0] hover:ring-primary-100'}`;

  return (
    <section aria-label="Bremsweg-Rechner Winter" className="not-prose my-8 rounded-[20px] bg-[#F5F8FF] p-5 ring-1 ring-[#DCE4FF] sm:p-6">
      <div className="text-[12px] font-semibold uppercase tracking-wide text-primary-100">Rechner</div>
      <h3 className="mt-1 text-[20px] font-bold text-[#16171A]">Bremsweg-Rechner: Wie weit rutscht mein Auto im Winter?</h3>
      <div className="mt-1 text-[14px] text-[#5A5B61]">Tempo, Straße, Reifen und Profiltiefe wählen – der Rechner zeigt den Anhalteweg bis zum Stillstand.</div>

      <label className="mt-5 block">
        <span className="text-[13px] font-semibold text-[#16171A]">Geschwindigkeit</span>
        <span className="mt-1 flex items-center gap-2">
          <input type="range" min={30} max={130} step={10} value={speed} onChange={e => setSpeed(Number(e.target.value))}
            className="w-full accent-[#2B59FF]" aria-label="Geschwindigkeit in km/h" />
          <span className="w-[86px] shrink-0 rounded-[8px] bg-white px-2 py-1 text-right text-[15px] font-bold tabular-nums ring-1 ring-[#E4E7F0]">{speed} km/h</span>
        </span>
      </label>

      <fieldset className="mt-4">
        <legend className="text-[13px] font-semibold text-[#16171A]">Straße</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {ROADS.map(r => <button key={r.key} type="button" aria-pressed={road === r.key} className={pill(road === r.key)} onClick={() => setRoad(r.key)}>{r.label}</button>)}
        </div>
      </fieldset>
      <fieldset className="mt-3">
        <legend className="text-[13px] font-semibold text-[#16171A]">Meine Reifen</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {TYRES.map(t => <button key={t.key} type="button" aria-pressed={tyre === t.key} className={pill(tyre === t.key)} onClick={() => setTyre(t.key)}>{t.label}</button>)}
        </div>
      </fieldset>
      <fieldset className="mt-3">
        <legend className="text-[13px] font-semibold text-[#16171A]">Profiltiefe</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {TREADS.map(t => <button key={t} type="button" aria-pressed={tread === t} className={pill(tread === t)} onClick={() => setTread(t)}>{t === 8 ? 'Neu (8 mm)' : `${t} mm`}</button>)}
        </div>
      </fieldset>

      <div className={`mt-5 rounded-[14px] p-4 ring-1 ${warn ? 'bg-[#FEF2F2] ring-[#F5B5B5]' : 'bg-white ring-[#E4E7F0]'}`} role="status" aria-live="polite">
        <div className="text-[13px] font-semibold text-[#2B2D33]">Ihr Anhalteweg</div>
        <div className="mt-1 text-[32px] font-bold tabular-nums text-[#16171A]">{m(mine.total)}</div>
        <div className="text-[13px] text-[#2B2D33]">
          {m(mine.reaction)} Reaktionsweg (1 Sekunde) + {m(mine.braking)} Bremsweg.
          {extra >= 1 ? <> Das sind <strong>{m(extra)} mehr</strong> als mit neuen Winterreifen.</> : null}
        </div>
        {warn ? <div className="mt-2 text-[13px] font-semibold text-[#991B1B]">
          {tyre === 'summer' ? 'Sommerreifen sind bei Schnee und Eis nicht erlaubt (situative Winterreifenpflicht) und brauchen etwa den doppelten Bremsweg.' : 'Unter 4 mm verlieren Winterreifen deutlich Grip auf Schnee – der ADAC rät dann zum Wechsel.'}
        </div> : null}
      </div>

      <div className="mt-4 space-y-2" aria-label="Vergleich nach Reifenart">
        <div className="text-[13px] font-semibold text-[#16171A]">Vergleich bei {speed} km/h, {ROADS.find(r => r.key === road)?.label.toLowerCase()}, {tread} mm Profil</div>
        {rows.map(r => (
          <div key={r.key} className="grid grid-cols-[120px_1fr_52px] items-center gap-2 text-[13px]">
            <span className={r.key === tyre ? 'font-semibold text-primary-100' : 'text-[#2B2D33]'}>{r.label}</span>
            <span className="h-3 overflow-hidden rounded-full bg-white ring-1 ring-[#E4E7F0]">
              <span className={`block h-full rounded-full ${r.key === tyre ? 'bg-primary-100' : 'bg-[#9AA8D6]'}`} style={{ width: `${(r.d.total / max) * 100}%` }} />
            </span>
            <span className="text-right font-semibold tabular-nums">{m(r.d.total)}</span>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/winterreifen" className="inline-flex items-center rounded-full bg-primary-100 px-4 py-2 text-[14px] font-semibold text-white hover:opacity-90">
          Winterreifen-Preise vergleichen
        </Link>
        <Link href="/ganzjahresreifen" className="inline-flex items-center rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-primary-100 ring-1 ring-[#DCE4FF] hover:bg-[#EEF3FF]">
          Ganzjahresreifen ansehen
        </Link>
      </div>
      <div className="mt-3 text-[11px] text-[#6B6E76]">
        Richtwerte aus typischen Reibwerten, abgeglichen mit Messungen (ADAC Profiltiefen-Test, Continental-Test via AUTO BILD). Der echte Bremsweg hängt von Auto, Reifenmodell, ABS und Temperatur ab.
      </div>
    </section>
  );
}
