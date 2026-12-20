/**
 * "How does this tyre rank in its size?" — facts computed by the backend from
 * every tyre Reifexa compares in the same size (and season). Server-rendered,
 * so each product page carries information no other page has.
 */
export type SizeFacts = {
  compared: number;
  season?: string;
  priceMedian?: number | null;
  cheaperThanPct?: number | null;
  wetGripPct?: number | null;
  fuelPct?: number | null;
  quietPct?: number | null;
  myNoiseDb?: number | null;
};

const euro = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

function Row({ label, pct, text }: { label: string; pct: number; text: string }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] gap-1.5 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center sm:gap-4">
      <span className="text-[14px] font-semibold text-[#16171A]">{label}</span>
      <span className="min-w-0">
        <span className="block h-2.5 overflow-hidden rounded-full bg-[#E9ECF3]" aria-hidden>
          <span className="block h-full rounded-full bg-primary-100" style={{ width: `${Math.max(4, pct)}%` }} />
        </span>
        <span className="mt-1 block text-[13px] text-[#5B5D63]">{text}</span>
      </span>
    </li>
  );
}

export default function SizeComparison({
  facts,
  name,
  size,
  price,
}: {
  facts?: SizeFacts | null;
  name: string;
  size?: string;
  price?: number | null;
}) {
  if (!facts || !size || facts.compared < 5) return null;
  const group = `${facts.compared} ${facts.season || 'Reifen'} in ${size}`;
  const rows: { label: string; pct: number; text: string }[] = [];
  if (facts.cheaperThanPct != null)
    rows.push({ label: 'Preis', pct: facts.cheaperThanPct, text: `So günstig oder günstiger als ${facts.cheaperThanPct} % der ${group}.` });
  if (facts.wetGripPct != null)
    rows.push({ label: 'Nasshaftung (EU-Label)', pct: facts.wetGripPct, text: `Mindestens so gut wie ${facts.wetGripPct} % der verglichenen Reifen.` });
  if (facts.fuelPct != null)
    rows.push({ label: 'Rollwiderstand (EU-Label)', pct: facts.fuelPct, text: `Mindestens so sparsam wie ${facts.fuelPct} % der verglichenen Reifen.` });
  if (facts.quietPct != null)
    rows.push({
      label: 'Abrollgeräusch',
      pct: facts.quietPct,
      text: `${facts.myNoiseDb ? `${facts.myNoiseDb} dB – ` : ''}mindestens so leise wie ${facts.quietPct} % der verglichenen Reifen.`,
    });
  if (!rows.length) return null;

  return (
    <section className="py-10 md:py-14" aria-labelledby="size-compare-title">
      <div className="custom-container">
        <div className="rounded-[20px] border border-[#E9ECF3] bg-white p-5 md:p-8">
          <h2 id="size-compare-title" className="text-[22px] font-semibold leading-tight text-[#16171A] md:text-[28px]">
            So schneidet der {name} in {size} ab
          </h2>
          <p className="mt-2 text-[14px] text-[#5B5D63] md:text-[15px]">
            Verglichen mit {group}, die Reifexa aktuell bei mehreren Händlern vergleicht.
            {facts.priceMedian && price
              ? ` Typischer Preis in dieser Größe: ${euro(facts.priceMedian)} – dieser Reifen ab ${euro(price)}.`
              : ''}
          </p>
          <ul className="mt-6 flex flex-col gap-5">
            {rows.map(r => (
              <Row key={r.label} {...r} />
            ))}
          </ul>
          <p className="mt-5 text-[12px] text-[#8A8D93]">
            Berechnet aus den Preisen und EU-Reifenlabel-Werten der Reifen dieser Größe in unserem Vergleich; wird laufend aktualisiert.
          </p>
        </div>
      </div>
    </section>
  );
}
