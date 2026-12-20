import { formatEuro } from '@/libs/money';
import { TYPE_LABEL, mm, wheelSizeLabel, wheelTitle, type WheelDetail } from '@/libs/wheels';

/** Questions people search for a wheel, answered from this wheel's own data. */
export function wheelFaq(w: WheelDetail): { q: string; a: string }[] {
  const t = wheelTitle(w);
  const size = wheelSizeLabel(w);
  const out: { q: string; a: string }[] = [
    {
      q: `Was kostet die ${t} ${size}?`,
      a: `Die ${t} in ${size}${w.et !== undefined ? ` ET${mm(w.et)}` : ''} gibt es ab ${formatEuro(w.minPrice)} pro Felge bei ${w.offerCount} ${w.offerCount === 1 ? 'Händler' : 'Händlern'}; ein Satz mit 4 Felgen kostet damit ab ${formatEuro(w.minPrice * 4)}.${w.maxPrice && w.maxPrice > w.minPrice ? ` Zwischen günstigstem und teuerstem Angebot liegen ${formatEuro(w.maxPrice - w.minPrice)} pro Felge.` : ''}`,
    },
  ];
  if (w.pcdLabel)
    out.push({
      q: `Passt die ${t} mit Lochkreis ${w.pcdLabel} auf mein Auto?`,
      a: `Lochkreis (${w.pcdLabel}), Mittenloch${w.centerBore ? ` (${mm(w.centerBore)} mm)` : ''} und Einpresstiefe${w.et !== undefined ? ` (ET${mm(w.et)})` : ''} müssen zu Ihrem Fahrzeug passen, und für die Kombination braucht es eine Freigabe (ABE, Gutachten oder Eintragung). Mit der Suche nach Auto auf Reifexa sehen Sie passende Größen; der Felgenrechner zeigt, wie weit das Rad gegenüber Ihrer jetzigen Felge nach innen oder außen wandert.`,
    });
  out.push({
    q: `Ist die ${t} eine ${TYPE_LABEL[w.type]}?`,
    a: `Ja, es handelt sich um eine ${TYPE_LABEL[w.type]}${w.color ? ` in ${w.color}` : ''}${w.tyreSize ? ` mit montierten Reifen ${w.tyreSize}` : ''}.${w.certificate ? ` Freigabe laut Händler: ${w.certificate}.` : ''}`,
  });
  out.push({
    q: 'Sind Versand und Montage im Preis enthalten?',
    a: 'Die Preise gelten pro Felge inkl. MwSt.; ob Versandkosten anfallen, steht bei jedem Angebot. Montage, Reifen (außer bei Kompletträdern), Radschrauben und Reifendrucksensoren sind in der Regel nicht enthalten.',
  });
  return out;
}
