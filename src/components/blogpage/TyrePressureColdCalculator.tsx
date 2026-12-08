'use client';

import { useState } from 'react';
import Link from 'next/link';

/**
 * Reifendruck-Kälte-Rechner.
 *
 * Air in a tyre follows Gay-Lussac: the ABSOLUTE pressure changes with the
 * absolute temperature. Gauge pressure (what the pump shows) = absolute − 1,013 bar.
 *   p2 = (p1 + 1,013) · (T2 + 273,15) / (T1 + 273,15) − 1,013
 * For normal car pressures this is ≈ 0,1 bar per 10 °C – the rule of thumb
 * tyre makers give (e.g. Continental).
 */
const ATM = 1.013;
const K = 273.15;

const atTemp = (gauge: number, from: number, to: number) => (gauge + ATM) * ((to + K) / (from + K)) - ATM;
const bar = (n: number) => n.toFixed(1).replace('.', ',');
const bar2 = (n: number) => n.toFixed(2).replace('.', ',');

function NumberField({ label, hint, value, onChange, min, max, step, unit }: {
  label: string; hint?: string; value: number; onChange: (n: number) => void;
  min: number; max: number; step: number; unit: string;
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-[#16171A]">{label}</span>
      {hint ? <span className="block text-[12px] text-[#5A5B61]">{hint}</span> : null}
      <span className="mt-1 flex items-center gap-2">
        <input
          type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="w-full accent-[#2B59FF]" aria-label={label}
        />
        <span className="w-[78px] shrink-0 rounded-[8px] bg-white px-2 py-1 text-right text-[15px] font-bold tabular-nums text-[#16171A] ring-1 ring-[#E4E7F0]">
          {step < 1 ? bar(value) : value} {unit}
        </span>
      </span>
    </label>
  );
}

export default function TyrePressureColdCalculator() {
  const [spec, setSpec] = useState(2.3);      // Herstellerwert (Tankdeckel)
  const [garage, setGarage] = useState(15);   // wo gepumpt wird
  const [outside, setOutside] = useState(-5); // Fahrt draußen
  const [measured, setMeasured] = useState(2.3);

  // Pressure you must fill at the pump so the tyre has `spec` outside
  const fillTarget = atTemp(spec, outside, garage);
  // What the current fill becomes outside
  const outsidePressure = atTemp(measured, garage, outside);
  const missing = spec - outsidePressure;
  const status =
    missing <= 0.05 ? 'ok' : missing <= 0.2 ? 'low' : 'tooLow';

  const tone = {
    ok: { box: 'bg-[#ECFDF3] ring-[#A6E9C1]', text: 'text-[#166534]', title: 'Passt – genug Druck auch bei Kälte' },
    low: { box: 'bg-[#FFF8E6] ring-[#F5D48A]', text: 'text-[#8A5A00]', title: 'Etwas zu wenig – beim nächsten Tanken nachfüllen' },
    tooLow: { box: 'bg-[#FEF2F2] ring-[#F5B5B5]', text: 'text-[#991B1B]', title: 'Deutlich zu wenig – bald nachfüllen' },
  }[status];

  return (
    <section aria-label="Reifendruck-Rechner für Kälte" className="not-prose my-8 rounded-[20px] bg-[#F5F8FF] p-5 ring-1 ring-[#DCE4FF] sm:p-6">
      <div className="text-[12px] font-semibold uppercase tracking-wide text-primary-100">Rechner</div>
      <h3 className="mt-1 text-[20px] font-bold text-[#16171A]">Reifendruck bei Kälte: Wie viel muss ich pumpen?</h3>
      <div className="mt-1 text-[14px] text-[#5A5B61]">
        Schieberegler einstellen – der Rechner zeigt, welcher Druck draußen tatsächlich im Reifen ist und was Sie an der Tankstelle einfüllen sollten.
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <NumberField label="Herstellerwert" hint="Aufkleber im Tankdeckel oder in der Fahrertür"
          value={spec} onChange={setSpec} min={1.8} max={3.5} step={0.1} unit="bar" />
        <NumberField label="Gemessen an der Säule" hint="Was das Messgerät jetzt anzeigt (kalte Reifen)"
          value={measured} onChange={setMeasured} min={1.5} max={3.5} step={0.1} unit="bar" />
        <NumberField label="Temperatur beim Pumpen" hint="Tiefgarage, Werkstatt oder Tankstelle"
          value={garage} onChange={setGarage} min={-15} max={30} step={1} unit="°C" />
        <NumberField label="Temperatur draußen" hint="Typische Fahrt-Temperatur, z. B. morgens"
          value={outside} onChange={setOutside} min={-20} max={25} step={1} unit="°C" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className={`rounded-[14px] p-4 ring-1 ${tone.box}`} role="status" aria-live="polite">
          <div className={`text-[13px] font-semibold ${tone.text}`}>{tone.title}</div>
          <div className="mt-1 text-[28px] font-bold tabular-nums text-[#16171A]">{bar(outsidePressure)} bar</div>
          <div className="text-[13px] text-[#2B2D33]">
            So viel Druck haben Ihre Reifen bei {outside} °C draußen
            {missing > 0.05 ? <> – <strong>{bar2(missing)} bar</strong> unter dem Herstellerwert.</> : '.'}
          </div>
        </div>
        <div className="rounded-[14px] bg-white p-4 ring-1 ring-[#E4E7F0]">
          <div className="text-[13px] font-semibold text-primary-100">Einfüllen bei {garage} °C</div>
          <div className="mt-1 text-[28px] font-bold tabular-nums text-[#16171A]">{bar(Math.ceil(fillTarget * 10 - 0.001) / 10)} bar</div>
          <div className="text-[13px] text-[#2B2D33]">
            Damit stimmen draußen bei {outside} °C wieder {bar(spec)} bar.
            {garage - outside >= 10 ? ' Je wärmer der Ort beim Pumpen, desto mehr müssen Sie aufschlagen.' : ''}
          </div>
        </div>
      </div>

      <ul className="mt-4 space-y-1 text-[13px] text-[#2B2D33]">
        <li>• Faustregel: pro 10 °C weniger sinkt der Druck um etwa 0,1 bar.</li>
        <li>• Immer bei kalten Reifen messen – nach der Fahrt zeigt das Gerät zu viel an. Warme Reifen nie ablassen.</li>
        <li>• Nennt Ihr Hersteller einen eigenen Winterwert (oft +0,2 bar), gilt dieser.</li>
      </ul>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/winterreifen" className="inline-flex items-center rounded-full bg-primary-100 px-4 py-2 text-[14px] font-semibold text-white hover:opacity-90">
          Winterreifen-Preise vergleichen
        </Link>
        <Link href="/reifengroessen-rechner" className="inline-flex items-center rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-primary-100 ring-1 ring-[#DCE4FF] hover:bg-[#EEF3FF]">
          Reifengröße prüfen
        </Link>
      </div>
      <div className="mt-3 text-[11px] text-[#6B6E76]">Berechnung nach dem Gasgesetz (Gay-Lussac). Richtwert – maßgeblich ist die Angabe Ihres Fahrzeugherstellers.</div>
    </section>
  );
}
