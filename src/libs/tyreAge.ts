/** Production date from the last four digits of the DOT number: week and year ("2324" = week 23 of 2024). */
export type TyreAge = { week: number; year: number; made: Date; years: number } | { error: string };

function isoWeekStart(year: number, week: number): Date {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const monday = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 864e5);
  return new Date(monday.getTime() + (week - 1) * 7 * 864e5);
}

export function tyreAge(input: string, today: Date): TyreAge {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 3) return { error: 'Drei Ziffern stehen auf Reifen aus der Zeit vor 2000. Sie sind viel zu alt und gehören nicht mehr ans Auto.' };
  if (digits.length !== 4) return { error: 'Bitte die letzten vier Ziffern der DOT-Nummer eingeben, zum Beispiel 2324.' };
  const week = Number(digits.slice(0, 2));
  const year = 2000 + Number(digits.slice(2));
  if (week < 1 || week > 53) return { error: 'Die ersten zwei Ziffern sind die Woche, also 01 bis 53. Bitte noch einmal ablesen.' };
  const made = isoWeekStart(year, week);
  if (made > today) return { error: `Woche ${week} in ${year} liegt in der Zukunft. Bitte noch einmal ablesen.` };
  return { week, year, made, years: (today.getTime() - made.getTime()) / (365.25 * 864e5) };
}

export type AgeAdvice = { level: 'ok' | 'check' | 'replace'; title: string; text: string };

/** Rule of thumb of the ADAC: summer tyres at most 8 to 10 years, winter tyres lose quality from about 6 years, at most 8. */
export function ageAdvice(years: number, season: 'Sommerreifen' | 'Winterreifen' | 'Ganzjahresreifen'): AgeAdvice {
  const [check, replace] = season === 'Sommerreifen' ? [8, 10] : [6, 8];
  if (years >= replace) return { level: 'replace', title: 'Zu alt: bitte ersetzen', text: `${season} sollten höchstens ${replace} Jahre alt werden, auch wenn das Profil noch gut ist.` };
  if (years >= check) return { level: 'check', title: 'Bald ersetzen', text: `Ab etwa ${check} Jahren lässt die Haftung von ${season} nach. Lassen Sie die Reifen in der Werkstatt prüfen.` };
  return { level: 'ok', title: 'Alter in Ordnung', text: 'Prüfen Sie auch das Profil und achten Sie auf Risse und Beulen.' };
}
