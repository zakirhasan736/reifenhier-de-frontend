/** "So lesen Sie die Reifengröße" – annotated 205/55 R16 91V + other German markings. */

const PARTS = [
  { code: '205', name: 'Reifenbreite', text: 'Breite in Millimetern von Flanke zu Flanke.', tone: '#3A64F6' },
  { code: '/55', name: 'Querschnitt', text: 'Flankenhöhe in Prozent der Breite: 55 % von 205 mm ≈ 113 mm.', tone: '#7C3AED' },
  { code: 'R', name: 'Bauart', text: 'R = Radialreifen – heute bei fast allen Pkw-Reifen.', tone: '#0E9384' },
  { code: '16', name: 'Felgendurchmesser', text: 'Passende Felge in Zoll (16″ = 406 mm).', tone: '#E8590C' },
  { code: '91', name: 'Tragfähigkeitsindex', text: 'Last pro Reifen: 91 = 615 kg. Darf nicht unter dem Wert im Fahrzeugschein liegen.', tone: '#B54708' },
  { code: 'V', name: 'Geschwindigkeitsindex', text: 'Höchstgeschwindigkeit: V = 240 km/h. Bei Winterreifen ist ein niedrigerer Index mit Aufkleber erlaubt.', tone: '#C11574' },
];

const MARKINGS = [
  { code: 'C', example: '215/65 R16C', text: 'Commercial – verstärkter Reifen für Transporter und Wohnmobile mit höherer Traglast.' },
  { code: 'XL / RF', example: '225/45 R17 94W XL', text: 'Extra Load / Reinforced – höhere Tragfähigkeit bei gleicher Größe, oft mit höherem Luftdruck.' },
  { code: 'ZR', example: '245/40 ZR18', text: 'Alte Kennzeichnung für Reifen über 240 km/h; heute steht der Index (W, Y) zusätzlich dahinter.' },
  { code: 'M+S / 3PMSF', example: 'Schneeflocke im Berg', text: 'In Deutschland gilt bei Winterwetter nur das Alpine-Symbol (3PMSF) als Winterreifen; reines M+S reicht seit Oktober 2024 nicht mehr.' },
  { code: 'RSC / SSR / ROF', example: '225/45 R17 91W RSC', text: 'Runflat-Reifen mit Notlaufeigenschaften – nur auf Fahrzeugen mit Reifendruckkontrolle fahren.' },
  { code: 'DOT 2525', example: 'Produktionsdatum', text: 'Die letzten vier Ziffern zeigen das Produktionsdatum: Woche 25 im Jahr 2025. So erkennen Sie, wie alt ein Reifen ist.' },
  { code: 'LT / Zoll', example: '31x10.50 R15 LT', text: 'Geländereifen in Zoll: 31″ Durchmesser, 10,5″ breit, 15″ Felge. LT = Light Truck.' },
  { code: '165 R14', example: 'ohne Querschnitt', text: 'Ältere Schreibweise ohne Querschnittsangabe – gemeint ist ein Querschnitt von etwa 80–82 %.' },
];

export default function TyreSizeAnatomy() {
  return (
    <section className="rounded-[18px] border border-[#E9ECF3] bg-mono-0 p-4 md:p-6">
      <h2 className="text-[22px] font-semibold text-[#16171A] md:text-[26px]">So lesen Sie die Reifengröße</h2>
      <p className="mt-2 max-w-3xl text-[15px] leading-[160%] text-[#404042]">
        Die Größe steht auf der Reifenflanke und in der Zulassungsbescheinigung Teil I (Felder 15.1 und 15.2) bzw. im CoC-Papier. Beispiel:
      </p>

      <div className="mt-4 flex flex-wrap items-end justify-center gap-x-1 gap-y-3 rounded-[16px] bg-[#16171A] px-4 py-6 md:gap-x-2">
        {PARTS.map(p => (
          <span key={p.code} className="flex flex-col items-center">
            <span className="font-mono text-[30px] font-bold leading-none tracking-tight md:text-[46px]" style={{ color: p.tone }}>
              {p.code}
            </span>
            <span className="mt-1.5 h-1 w-full rounded-full" style={{ background: p.tone }} />
          </span>
        ))}
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PARTS.map(p => (
          <li key={p.code} className="flex gap-3 rounded-[12px] bg-[#F7F8FB] p-3">
            <span className="mt-0.5 h-8 min-w-[42px] rounded-[8px] px-1.5 text-center font-mono text-[15px] font-bold leading-8 text-mono-0" style={{ background: p.tone }}>
              {p.code}
            </span>
            <p className="text-[13.5px] leading-snug text-[#404042]">
              <b className="text-[#16171A]">{p.name}:</b> {p.text}
            </p>
          </li>
        ))}
      </ul>

      <h3 className="mb-2 mt-6 text-[18px] font-semibold text-[#16171A]">Weitere Angaben auf dem Reifen</h3>
      <dl className="grid gap-2 sm:grid-cols-2">
        {MARKINGS.map(m => (
          <div key={m.code} className="rounded-[12px] border border-[#EEF0F4] p-3">
            <dt className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-mono text-[15px] font-bold text-[#16171A]">{m.code}</span>
              <span className="text-[12px] text-[#6B6E76]">{m.example}</span>
            </dt>
            <dd className="mt-1 text-[13.5px] leading-snug text-[#404042]">{m.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
