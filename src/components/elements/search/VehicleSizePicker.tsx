'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { carSizes, type CarResult, type CarSize } from '@/components/searchlight/api';
import { CAR_MODELS } from '@/components/searchlight/carModels';
import { API_BASE } from '@/libs/autoApi';

type Vehicle = { make: string; model: string; label: string; known?: boolean };
const vehicles: Vehicle[] = Object.entries(CAR_MODELS).flatMap(([make, models]) =>
  models.map(model => ({ make, model, label: `${make} ${model}` })),
);
const keyOf = (v: { make: string; model: string }) => `${v.make} ${v.model}`.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Models from our vehicle database (same data as the Auto-API) come first and
 * are marked known; the built-in list stays as a fallback (unknown cars are
 * looked up once and then added to the database).
 */
async function loadCatalog(signal: AbortSignal): Promise<Vehicle[] | null> {
  try {
    const r = await fetch(`${API_BASE}/api/fitment/catalog`, { signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { makes?: { make: string; models: string[] }[] };
    if (!Array.isArray(j.makes)) return null;
    const known: Vehicle[] = j.makes.flatMap(m => m.models.map(model => ({ make: m.make, model, label: `${m.make} ${model}`, known: true })));
    const seen = new Set(known.map(keyOf));
    return [...known, ...vehicles.filter(v => !seen.has(keyOf(v)))];
  } catch {
    return null;
  }
}

const SAVED_KEY = 'rx_my_car';
// Year list: fixed on the server render (no clock → no hydration mismatch),
// extended to next year's models after mount.
const yearsUpTo = (newest: number) => Array.from({ length: newest + 1 - 1995 }, (_, i) => String(newest - i));

type SavedCar = { make: string; model: string; year: string; size?: string };

function searchText(text: string) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\bvolkswagen\b/g, 'vw').replace(/\bmercedes[- ]benz\b/g, 'mercedes')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

const sizeLabel = (s: CarSize) => `${s.width}/${s.height} R${s.diameter}`;

function readSaved(): SavedCar | null {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v.make === 'string' && typeof v.model === 'string' ? v : null;
  } catch {
    return null;
  }
}
function writeSaved(car: SavedCar | null) {
  try {
    if (car) localStorage.setItem(SAVED_KEY, JSON.stringify(car));
    else localStorage.removeItem(SAVED_KEY);
  } catch {
    /* private mode */
  }
}

/**
 * "Nach Auto": brand + model (autocomplete, keyboard friendly), optional year.
 * Choosing a car looks the sizes up straight away; a single size is applied
 * automatically. The last car is remembered on this device for one-tap reuse.
 */
export default function VehicleSizePicker({ onSize, selectedSize }: {
  onSize: (size: CarSize) => void;
  selectedSize: string;
}) {
  const [query, setQuery] = useState('');
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [year, setYear] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CarResult | null>(null);
  const [message, setMessage] = useState('');
  const [active, setActive] = useState(0);
  const [saved, setSaved] = useState<SavedCar | null>(null);
  const [years, setYears] = useState(() => yearsUpTo(2026));
  const [list, setList] = useState<Vehicle[]>(vehicles);
  // build years this model was really made in (from the database)
  const [modelYears, setModelYears] = useState<string[] | null>(null);
  const pending = useRef<AbortController | null>(null);

  // localStorage only after mount (server HTML must not depend on it)
  useEffect(() => {
    setSaved(readSaved());
    setYears(yearsUpTo(Math.max(2026, new Date().getFullYear() + 1)));
    const catalogAbort = new AbortController();
    loadCatalog(catalogAbort.signal).then(found => { if (found) setList(found); });
    return () => {
      pending.current?.abort();
      catalogAbort.abort();
    };
  }, []);

  const words = searchText(query).split(' ').filter(Boolean);
  const matches = !vehicle && words.length ? list.filter(candidate => {
    const label = searchText(candidate.label);
    return words.every(word => label.includes(word));
  }).slice(0, 8) : [];

  function clearResult() {
    pending.current?.abort();
    setBusy(false);
    setResult(null);
    setMessage('');
  }

  function apply(size: CarSize, car: Vehicle, carYear: string) {
    onSize(size);
    const next = { make: car.make, model: car.model, year: carYear, size: sizeLabel(size) };
    writeSaved(next);
    setSaved(next);
  }

  async function lookup(selected: Vehicle, carYear: string) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    if (!vehicle || keyOf(vehicle) !== keyOf(selected)) {
      setModelYears(null);
      fetch(`${API_BASE}/api/fitment/catalog/years?make=${encodeURIComponent(selected.make)}&model=${encodeURIComponent(selected.model)}`)
        .then(r => (r.ok ? r.json() : null))
        .then((j: { years?: number[] } | null) => { if (j?.years?.length) setModelYears(j.years.map(String)); })
        .catch(() => undefined);
    }
    setVehicle(selected);
    setQuery(selected.label);
    setBusy(true);
    setMessage('');
    setResult(null);
    try {
      const response = await carSizes({ make: selected.make, model: selected.model, year: carYear }, controller.signal);
      if (controller.signal.aborted) return;
      if (response.error || !response.sizes?.length) {
        setMessage('Für dieses Modell haben wir noch keine Größen. Die Größe steht auf der Reifenflanke (z. B. 205/55 R16) oder im Fahrzeugschein, Feld 15.1 – dann „Nach Größe“ wählen.');
      } else {
        setResult(response);
        if (response.sizes.length === 1) apply(response.sizes[0], selected, carYear);
      }
    } catch {
      if (!controller.signal.aborted) setMessage('Die Fahrzeugsuche ist gerade nicht erreichbar. Bitte gleich noch einmal versuchen.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function choose(match: Vehicle) {
    void lookup(match, year);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selected = vehicle ?? matches[active] ?? matches[0];
    if (selected) void lookup(selected, year);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!matches.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive(i => Math.min(i + 1, matches.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(i => Math.max(i - 1, 0));
    } else if (event.key === 'Escape') {
      setQuery('');
    }
  }

  function reuseSaved(car: SavedCar) {
    const match = list.find(v => v.make === car.make && v.model === car.model) || { make: car.make, model: car.model, label: `${car.make} ${car.model}` };
    setYear(car.year || '');
    void lookup(match, car.year || '');
  }

  const listId = 'vehicle-suggestions';

  return <form className="space-y-3" onSubmit={onSubmit}>
    {saved && !vehicle && (
      <div className="flex items-center gap-2 rounded-[10px] border border-[#DCE4FF] bg-[#F5F8FF] p-2">
        <button type="button" onClick={() => reuseSaved(saved)}
          className="min-w-0 flex-1 text-left text-[13px] leading-snug">
          <span className="block font-semibold text-primary-100">Mein Auto: {saved.make} {saved.model}{saved.year ? ` (${saved.year})` : ''}</span>
          {saved.size ? <span className="text-[#585D68]">Zuletzt: {saved.size} – tippen zum Anzeigen</span> : null}
        </button>
        <button type="button" aria-label="Gespeichertes Auto entfernen" title="Entfernen"
          onClick={() => { writeSaved(null); setSaved(null); }}
          className="rounded-[6px] px-2 py-1 text-[16px] leading-none text-[#585D68] hover:bg-white">×</button>
      </div>
    )}

    <label className="block text-[13px] font-semibold">
      Marke und Modell
      <input
        className="mt-1 w-full rounded-[9px] border border-[#E4E7EE] p-2 text-[14px] font-normal"
        type="search" maxLength={100} placeholder="z. B. VW Golf, Opel Corsa"
        autoComplete="off" value={query}
        role="combobox" aria-expanded={matches.length > 0} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={matches.length ? `${listId}-${active}` : undefined}
        onKeyDown={onKeyDown}
        onChange={event => {
          clearResult();
          setVehicle(null);
          setModelYears(null);
          setActive(0);
          setQuery(event.target.value);
        }}
      />
    </label>
    {!vehicle && words.length > 0 && (matches.length ? <ul id={listId} role="listbox" aria-label="Fahrzeugvorschläge" className="max-h-56 overflow-y-auto rounded-[9px] border border-[#E4E7EE] bg-white">
      {matches.map((match, i) => <li key={match.label} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
        <button type="button" tabIndex={-1}
          className={`w-full px-3 py-2 text-left text-sm ${i === active ? 'bg-[#F5F8FF] text-primary-100' : 'hover:bg-[#F5F8FF]'}`}
          onMouseEnter={() => setActive(i)}
          onClick={() => choose(match)}>{match.label}</button>
      </li>)}
    </ul> : <p className="text-xs text-[#585D68]" role="status">Kein Modell gefunden – Marke und Modell prüfen, z. B. „Skoda Octavia“.</p>)}

    <label className="block text-[13px] font-semibold">
      Baujahr <span className="font-normal text-[#585D68]">(optional, genauer)</span>
      <select
        className="mt-1 w-full rounded-[9px] border border-[#E4E7EE] bg-white p-2 text-[14px] font-normal"
        value={year}
        onChange={event => {
          const y = event.target.value;
          setYear(y);
          if (vehicle) void lookup(vehicle, y);
        }}
      >
        <option value="">Alle Baujahre</option>
        {(modelYears?.length ? modelYears : years).map(y => <option key={y} value={y}>{y}</option>)}
      </select>
    </label>

    {!result && (
      <button type="submit" disabled={busy || (!vehicle && !matches.length)}
        className="w-full rounded-[9px] bg-primary-100 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? 'Suche läuft …' : 'Reifengrößen finden'}
      </button>
    )}
    {message && <p className="text-xs leading-relaxed text-[#585D68]" role="status">{message}</p>}

    {result?.sizes && vehicle && <fieldset className="space-y-2">
      <legend className="text-[13px] font-semibold">
        {result.sizes.length === 1 ? 'Passende Größe – Reifen werden angezeigt' : 'Größe wählen – Reifen werden sofort gefiltert'}
      </legend>
      {result.generation ? <p className="text-xs text-[#585D68]">{result.generation}</p> : null}
      <div className="flex flex-wrap gap-2">
        {result.sizes.map(size => {
          const label = sizeLabel(size);
          const pressed = selectedSize === label;
          return <button key={label} type="button" aria-pressed={pressed} onClick={() => apply(size, vehicle, year)}
            className={`rounded-[9px] border px-2.5 py-1.5 text-sm font-semibold tabular-nums ${pressed ? 'border-primary-100 bg-primary-100 text-white' : 'border-[#E4E7EE] hover:border-primary-100 hover:text-primary-100'}`}>
            {label}{size.loadIndex || size.speedIndex ? <span className="ml-1 font-normal opacity-80">{size.loadIndex}{size.speedIndex}</span> : null}
          </button>;
        })}
      </div>
      <p className="text-xs text-[#585D68]">{result.note || 'Bitte die Größe und Fahrzeugfreigabe vor dem Kauf prüfen.'}</p>
      <button type="button" className="text-xs font-semibold text-primary-100 underline"
        onClick={() => { clearResult(); setVehicle(null); setModelYears(null); setQuery(''); }}>
        Anderes Auto suchen
      </button>
    </fieldset>}
  </form>;
}
