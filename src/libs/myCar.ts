import { easterSunday } from '@/libs/season';

/** The car a visitor saved on this device (same entry as the size finder and the wheel search). Nothing is sent to us. */
export type MyCar = { make: string; model: string; year?: string; size?: string };
const CAR_KEY = 'rx_my_car';
const PRICE_KEY = 'rx_my_prices';

const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};
const write = (key: string, value: unknown) => {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked */
  }
};

export function readMyCar(): MyCar | null {
  const v = read(CAR_KEY) as MyCar | null;
  return v && typeof v.make === 'string' && typeof v.model === 'string' ? v : null;
}
export function forgetMyCar() {
  write(CAR_KEY, null);
  write(PRICE_KEY, null);
}

export type Prices = Record<string, number>;
export type Memory = { key: string; day: string; now: Prices; base?: { day: string; prices: Prices } };

/**
 * Prices of the last visit on an earlier day are the base for "cheaper since your last visit".
 * Several visits on one day keep the same base. Another size or season starts new.
 */
export function remember(old: Memory | null, key: string, day: string, now: Prices): Memory {
  if (!old || old.key !== key || typeof old.now !== 'object' || !old.now) return { key, day, now };
  return old.day === day ? { ...old, now } : { key, day, now, base: { day: old.day, prices: old.now } };
}

export function rememberPrices(key: string, day: string, now: Prices): Memory {
  const next = remember(read(PRICE_KEY) as Memory | null, key, day, now);
  write(PRICE_KEY, next);
  return next;
}

/** Changes of at least 10 cents against the base; negative = cheaper. */
export function changes(memory: Memory): Prices {
  const out: Prices = {};
  for (const [slug, price] of Object.entries(memory.now)) {
    const before = memory.base?.prices?.[slug];
    if (before && Math.abs(price - before) >= 0.1) out[slug] = Math.round((price - before) * 100) / 100;
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Calendar file with the next two tyre changes ("von O bis O": October and Easter). */
export function seasonCalendar(car: MyCar, links: { winter: string; summer: string }, today: Date): string {
  const next = (month: (y: number) => [number, number]) => {
    for (let y = today.getFullYear(); ; y++) {
      const [m, d] = month(y);
      if (new Date(y, m - 1, d) > today) return `${y}${pad(m)}${pad(d)}`;
    }
  };
  const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, ' ');
  const plusDay = (d: string) => { const x = new Date(Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6) + 1)); return `${x.getUTCFullYear()}${pad(x.getUTCMonth() + 1)}${pad(x.getUTCDate())}`; };
  const event = (id: string, day: string, title: string, url: string) => [
    'BEGIN:VEVENT', `UID:${id}-${day}@reifexa.de`, `DTSTAMP:${today.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${plusDay(day)}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(`Profil und Alter prüfen. Preise für ${car.size || 'Ihre Größe'}: ${url}`)}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P7D', `DESCRIPTION:${esc(title)}`, 'END:VALARM', 'END:VEVENT',
  ];
  const name = `${car.make} ${car.model}`;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Reifexa//Mein Auto//DE',
    ...event('winter', next(() => [10, 1]), `Winterreifen für ${name}`, links.winter),
    ...event('sommer', next(y => easterSunday(y)), `Sommerreifen für ${name}`, links.summer),
    'END:VCALENDAR',
  ];
  // calendar files allow 75 bytes per line; longer lines continue with a space
  return `${lines.map(l => l.replace(/(.{60})(?=.)/g, '$1\r\n ')).join('\r\n')}\r\n`;
}
