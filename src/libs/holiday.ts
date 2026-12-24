/**
 * Christmas and New Year on the website. Everything switches by itself (Berlin time):
 *   1.12. – 26.12.  Christmas      27.12. – 6.1.  New Year      then nothing is shown any more
 */
export type Holiday = 'christmas' | 'newyear';

export const HOLIDAY_FIRST = '2026-12-01';
const NEW_YEAR_FROM = '2026-12-27';
export const HOLIDAY_LAST = '2027-01-06';

/** YYYY-MM-DD in Germany */
export const berlinDay = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

export function holidayOf(now = new Date()): Holiday | null {
  const day = berlinDay(now);
  if (day < HOLIDAY_FIRST || day > HOLIDAY_LAST) return null;
  return day < NEW_YEAR_FROM ? 'christmas' : 'newyear';
}

/** DHL, DPD and Hermes: no delivery 25.–27.12. and on New Year's Day (checked 24.12.2026). */
export function deliveryNote(now = new Date()): string {
  const day = berlinDay(now);
  if (day < '2026-12-24') return '';
  if (day <= '2026-12-27') return 'Bestellen geht auch an den Feiertagen. Die großen Paketdienste liefern wieder ab Montag, 28. Dezember.';
  if (day <= '2027-01-01') return 'An Neujahr liefern die großen Paketdienste nicht. Danach geht es normal weiter.';
  return '';
}

export const HOLIDAY_GUIDES: Record<Holiday, { slug: string; title: string; text: string }[]> = {
  christmas: [
    { slug: 'reifen-zu-weihnachten-schenken-last-minute-geschenk-autofahrer', title: 'Reifen verschenken', text: 'Last-Minute-Geschenk mit Text für den Gutschein' },
    { slug: 'reifen-bestellen-weihnachten-feiertage-lieferung-2026', title: 'Wann kommen die Reifen?', text: 'Lieferung an den Feiertagen, Tag für Tag' },
  ],
  newyear: [
    { slug: 'reifen-kalender-2027-vorsaetze-autofahrer', title: 'Reifen-Kalender 2027', text: 'Zwölf Monate, zwölf kurze Aufgaben' },
    { slug: 'auto-silvester-parken-feuerwerk-reifen-check', title: 'Auto an Silvester', text: 'Sicher parken und Reifen-Check an Neujahr' },
  ],
};

/** "Reifentiefpreis DE" → "Reifentiefpreis" */
export const shopLabel = (v?: string) => (/^reifen DE$/i.test(v || '') ? 'reifen.de' : String(v || '').replace(/ DE$/, ''));
/** Van tyres carry a C in the name (215/65 R16C): show it, they do not belong on every car. */
export const sizeLabel = (size: string, name: string) => (/R\s*\d{2}\s*C\b/i.test(name) ? `${size}C` : size);
