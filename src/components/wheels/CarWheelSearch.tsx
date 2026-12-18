'use client';

import { useEffect, useMemo, useState } from 'react';
import { Car, Loader2, X } from 'lucide-react';
import { carSizes, type CarSize } from '@/components/searchlight/api';
import { CAR_MODELS } from '@/components/searchlight/carModels';
import { API_BASE } from '@/libs/autoApi';

export type ChosenCar = { make: string; model: string; year: string; diameters: number[]; widths: number[]; sizes: string[] };

const SAVED_KEY = 'rx_my_car';
const YEARS = Array.from({ length: 2027 - 1995 }, (_, i) => String(2026 - i));
const selCls =
  'w-full appearance-none rounded-[12px] border border-white/25 bg-white/15 px-3.5 py-3 text-[15px] font-semibold text-mono-0 backdrop-blur focus:border-white focus:outline-none disabled:opacity-50 [&>option]:text-[#16171A]';

/**
 * "Felgen nach Auto": make → model → year. Uses the same vehicle catalogue
 * and size lookup as tyre search, and remembers the car (shared with tyres).
 * Gives the factory rim diameters/widths; bolt-pattern fitment comes with the
 * wheel-fitment data (stage 3).
 */
export default function CarWheelSearch({ value, onChange }: { value: ChosenCar | null; onChange: (car: ChosenCar | null) => void }) {
  const [catalog, setCatalog] = useState<Record<string, string[]>>(CAR_MODELS);
  const [make, setMake] = useState(value?.make || '');
  const [model, setModel] = useState(value?.model || '');
  const [year, setYear] = useState(value?.year || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${API_BASE}/api/fitment/catalog`, { signal: ctrl.signal })
      .then(r => (r.ok ? r.json() : null))
      .then((j: { makes?: { make: string; models: string[] }[] } | null) => {
        if (!j?.makes?.length) return;
        const merged: Record<string, string[]> = { ...CAR_MODELS };
        for (const m of j.makes) merged[m.make] = [...new Set([...(m.models || []), ...(merged[m.make] || [])])];
        setCatalog(merged);
      })
      .catch(() => {});
    // prefill from the car the visitor picked for tyres
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_KEY) || 'null');
      if (!value && saved?.make && saved?.model) {
        setMake(saved.make);
        setModel(saved.model);
        if (saved.year) setYear(String(saved.year));
      }
    } catch {
      /* ignore */
    }
    return () => ctrl.abort();
  }, [value]);

  const makes = useMemo(() => Object.keys(catalog).sort((a, b) => a.localeCompare(b, 'de')), [catalog]);
  const models = useMemo(() => (make ? [...(catalog[make] || [])].sort((a, b) => a.localeCompare(b, 'de')) : []), [catalog, make]);

  async function search() {
    if (!make || !model) return;
    setBusy(true);
    setError('');
    try {
      const r = await carSizes({ make, model, year: year || undefined });
      const sizes: CarSize[] = r.sizes || [];
      if (!sizes.length) {
        setError(r.error || 'Für dieses Modell kennen wir noch keine Werksgrößen.');
        return;
      }
      const diameters = [...new Set(sizes.map(s => Number(s.diameter)).filter(Boolean))].sort((a, b) => a - b);
      const widths = [...new Set(sizes.map(s => Math.round(((Number(s.width) * 0.8) / 25.4) * 2) / 2).filter(Boolean))];
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify({ make, model, year }));
      } catch {
        /* ignore */
      }
      onChange({ make, model, year, diameters, widths, sizes: sizes.map(s => `${s.width}/${s.height} R${s.diameter}`) });
    } catch {
      setError('Suche gerade nicht möglich – bitte erneut versuchen.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <label className="sr-only" htmlFor="wh-make">Marke</label>
      <select id="wh-make" className={selCls} value={make} onChange={e => { setMake(e.target.value); setModel(''); }}>
        <option value="">Marke</option>
        {makes.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
      <label className="sr-only" htmlFor="wh-model">Modell</label>
      <select id="wh-model" className={selCls} value={model} disabled={!make} onChange={e => setModel(e.target.value)}>
        <option value="">Modell</option>
        {models.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
      <label className="sr-only" htmlFor="wh-year">Baujahr</label>
      <select id="wh-year" className={selCls} value={year} disabled={!model} onChange={e => setYear(e.target.value)}>
        <option value="">Baujahr (optional)</option>
        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
      <button
        type="button"
        onClick={search}
        disabled={!make || !model || busy}
        className="mt-1 inline-flex items-center justify-center gap-2 rounded-[12px] bg-mono-0 px-4 py-3 text-[15px] font-semibold text-[#16171A] transition-opacity disabled:opacity-60"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Car size={18} />} Passende Felgen zeigen
      </button>
      {error ? <p className="rounded-[10px] bg-white/15 px-3 py-2 text-[13px] text-mono-0">{error}</p> : null}
      {value ? (
        <div className="flex items-start justify-between gap-2 rounded-[12px] bg-white/15 px-3 py-2.5 text-[13px] text-mono-0">
          <span>
            <b>{value.make} {value.model}{value.year ? ` (${value.year})` : ''}</b>
            <br />
            Werksgrößen: {value.sizes.slice(0, 4).join(', ')}
            {value.sizes.length > 4 ? ' …' : ''}
          </span>
          <button type="button" aria-label="Auto entfernen" onClick={() => onChange(null)} className="rounded-full p-1 hover:bg-white/20">
            <X size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
