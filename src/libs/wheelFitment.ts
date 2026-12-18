/**
 * Rim + tyre fitment maths for the Felgenrechner (all lengths in mm).
 *
 * Conventions (seen from behind the wheel, hub face = 0):
 *  - ET (Einpresstiefe/offset): distance from the rim's centre plane to the
 *    hub face. Positive ET = centre plane lies outboard of the hub face, so
 *    the wheel sits further *inside* the arch.
 *  - A spacer (Spurplatte) of s mm moves the wheel out: effective ET = ET − s.
 *  - "inner" = towards suspension/strut, "outer" = towards fender lip.
 *  - Positive deltas mean "closer to that part" (less room).
 *
 * Values are nominal geometry (tyre section width = nominal width, rim width
 * = bead seat width). They are estimates, not a fitment guarantee — the
 * vehicle papers (CoC/ABE/Teilegutachten) are binding.
 */

export type Wheel = {
  width: number; // tyre section width, e.g. 205
  height: number; // aspect ratio, e.g. 55
  diameter: number; // rim diameter in inches, e.g. 16
  rimWidth: number; // rim width in inches, e.g. 6.5
  et: number; // offset in mm, e.g. 45
  spacer: number; // spacer per wheel in mm, 0 = none
};

const INCH = 25.4;
/** Rim flange allowance used for backspace: 1″ total (½″ per side), the usual
 *  backspace convention (6.5J ET45 → 140.25 mm). */
const FLANGE = 1 * INCH;

export function wheelGeometry(w: Wheel) {
  const sidewall = (w.width * w.height) / 100;
  const rimDiameter = w.diameter * INCH;
  const outer = rimDiameter + 2 * sidewall;
  const circumference = Math.PI * outer;
  const rimWidthMm = w.rimWidth * INCH;
  const etEff = w.et - (w.spacer || 0);
  // Hub face → inner edge of the rim incl. flange ("Backspace").
  const backspace = (rimWidthMm + FLANGE) / 2 + etEff;
  const frontspace = rimWidthMm + FLANGE - backspace;
  return {
    sidewall,
    rimDiameter,
    outer,
    circumference,
    revsPerKm: 1_000_000 / circumference,
    rimWidthMm,
    etEff,
    backspace,
    frontspace,
    /** inner tyre wall, measured inboard from the hub face */
    tyreInner: etEff + w.width / 2,
    /** outer tyre wall, measured outboard from the hub face */
    tyreOuter: w.width / 2 - etEff,
    rimInner: etEff + rimWidthMm / 2,
    rimOuter: rimWidthMm / 2 - etEff,
  };
}

export type WheelGeometry = ReturnType<typeof wheelGeometry>;

export type ClearanceInput = { fender: number; wheelWell: number; suspension: number; scrub: number };
export const DEFAULT_CLEARANCE: ClearanceInput = { fender: 50, wheelWell: 30, suspension: 50, scrub: 0 };

export type Status = 'ok' | 'warn' | 'bad' | 'same';

/** Compare a replacement wheel (b) with the reference wheel (a). */
export function compareWheels(a: Wheel, b: Wheel, clearance: ClearanceInput = DEFAULT_CLEARANCE) {
  const ga = wheelGeometry(a);
  const gb = wheelGeometry(b);
  const pct = (x: number, y: number) => (y ? ((x - y) / y) * 100 : 0);

  const tyreInner = gb.tyreInner - ga.tyreInner; // + = closer to suspension
  const rimInner = gb.rimInner - ga.rimInner;
  const tyreOuter = gb.tyreOuter - ga.tyreOuter; // + = sticks out further
  const rimOuter = gb.rimOuter - ga.rimOuter;
  const radial = (gb.outer - ga.outer) / 2; // + = closer to the wheel well top
  const scrubChange = ga.etEff - gb.etEff; // + = scrub radius more positive
  const speedFactor = gb.outer / ga.outer;

  const room = (have: number, used: number): Status => {
    if (Math.abs(used) < 1) return 'same';
    const left = have - used;
    return left < 0 ? 'bad' : left < 10 ? 'warn' : 'ok';
  };

  let brakes: Status;
  if (gb.rimDiameter < ga.rimDiameter) brakes = 'bad';
  else if (gb.rimDiameter > ga.rimDiameter) brakes = 'ok';
  else brakes = gb.etEff - ga.etEff > 5 ? 'warn' : gb.etEff - ga.etEff > 0.5 ? 'ok' : 'same';

  return {
    a: ga,
    b: gb,
    diameterPct: pct(gb.outer, ga.outer),
    circumferencePct: pct(gb.circumference, ga.circumference),
    speedFactor,
    speedAt: (shown: number) => shown * speedFactor,
    tyreInner,
    rimInner,
    tyreOuter,
    rimOuter,
    radial,
    scrubChange,
    scrubRadius: clearance.scrub + scrubChange,
    status: {
      suspension: room(clearance.suspension, Math.max(tyreInner, rimInner)),
      fender: room(clearance.fender, Math.max(tyreOuter, rimOuter)),
      wheelWell: room(clearance.wheelWell, radial),
      brakes,
      speedo: Math.abs(speedFactor - 1) <= 0.02 ? ('ok' as Status) : Math.abs(speedFactor - 1) <= 0.03 ? ('warn' as Status) : ('bad' as Status),
    },
    left: {
      suspension: clearance.suspension - Math.max(tyreInner, rimInner),
      fender: clearance.fender - Math.max(tyreOuter, rimOuter),
      wheelWell: clearance.wheelWell - radial,
    },
  };
}

export type WheelComparison = ReturnType<typeof compareWheels>;

const roundHalf = (x: number) => Math.round(x * 2) / 2;

/**
 * Rim width guide for a tyre (inches). Measuring-rim ratio grows as the
 * profile gets lower (ETRTO-style rule of thumb), allowed range around it.
 * 205/55 → 6.5″ (5.5–7.5), 225/45 → 7.5″ (7–8.5).
 */
export function rimWidthRange(width: number, height: number) {
  const ratio = height >= 70 ? 0.7 : height >= 60 ? 0.75 : height >= 50 ? 0.8 : height >= 45 ? 0.85 : 0.9;
  const rec = roundHalf((width * ratio) / INCH);
  const min = height <= 45 ? rec - 0.5 : rec - 1;
  const max = rec + 1;
  return { rec, min, max };
}

export type SizeCell = {
  width: number;
  height: number;
  diameter: number;
  rimWidth: number;
  deltaPct: number;
  kind: 'oe' | 'recommended' | 'optional';
};

export const GRID_WIDTHS = [145, 155, 165, 175, 185, 195, 205, 215, 225, 235, 245, 255, 265, 275, 285, 295, 305, 315, 325];
export const GRID_HEIGHTS = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80];

/**
 * Alternative sizes with a similar overall diameter (±tolerance), grouped by
 * rim diameter from minus-two to plus-three. "recommended" = within ±1.5 %
 * and a sensible width step; "optional" = within the tolerance.
 */
export function alternativeSizes(a: Pick<Wheel, 'width' | 'height' | 'diameter'>, tolerancePct = 3) {
  const ref = wheelGeometry({ ...a, rimWidth: 0, et: 0, spacer: 0 }).outer;
  const rows: { diameter: number; step: number; cells: SizeCell[] }[] = [];
  for (let step = -2; step <= 3; step++) {
    const diameter = a.diameter + step;
    if (diameter < 13 || diameter > 23) continue;
    const cells: SizeCell[] = [];
    // Realistic widths only (−20 … +40 mm), and per width the profile whose
    // diameter is closest to the original — one clean cell per width.
    for (const width of GRID_WIDTHS) {
      if (width < a.width - 20 || width > a.width + 40) continue;
      let best: SizeCell | null = null;
      for (const height of GRID_HEIGHTS) {
        const outer = diameter * INCH + (2 * width * height) / 100;
        const deltaPct = ((outer - ref) / ref) * 100;
        if (Math.abs(deltaPct) > tolerancePct) continue;
        const oe = width === a.width && height === a.height && diameter === a.diameter;
        const cell: SizeCell = {
          width,
          height,
          diameter,
          rimWidth: rimWidthRange(width, height).rec,
          deltaPct,
          kind: oe ? 'oe' : Math.abs(deltaPct) <= 1.5 ? 'recommended' : 'optional',
        };
        if (oe || !best || (best.kind !== 'oe' && Math.abs(deltaPct) < Math.abs(best.deltaPct))) best = cell;
      }
      if (best) cells.push(best);
    }
    if (cells.length) rows.push({ diameter, step, cells: cells.sort((x, y) => x.width - y.width || x.height - y.height) });
  }
  return rows;
}

export type Effect = { key: string; label: string; dir: 'better' | 'worse' | 'neutral'; text: string };

/** Typical tendencies of a size change (qualitative, German). */
export function sizeChangeEffects(a: Wheel, b: Wheel): Effect[] {
  const dw = b.width - a.width;
  const dd = b.diameter - a.diameter;
  const dh = b.height - a.height;
  const out: Effect[] = [];
  const add = (key: string, label: string, dir: Effect['dir'], text: string) => out.push({ key, label, dir, text });

  if (dw === 0 && dd === 0 && dh === 0) return out;

  if (dw > 0) {
    add('dry', 'Trockenhaftung', 'better', 'Ein breiterer Reifen hat eine größere Aufstandsfläche – tendenziell mehr Grip und kürzere Bremswege auf trockener Straße.');
    add('aqua', 'Aquaplaning', 'worse', 'Mehr Breite bedeutet mehr Wasser, das das Profil verdrängen muss – Aquaplaning setzt tendenziell früher ein.');
    add('fuel', 'Verbrauch', 'worse', 'Breitere Reifen haben meist einen höheren Rollwiderstand – der Verbrauch steigt leicht.');
    add('noise', 'Abrollgeräusch', 'worse', 'Breitere Reifen sind in der Regel etwas lauter.');
    add('winter', 'Schnee & Matsch', 'worse', 'Schmalere Reifen dringen besser in Schnee ein – für Winterreifen ist breiter selten besser.');
  } else if (dw < 0) {
    add('dry', 'Trockenhaftung', 'worse', 'Weniger Aufstandsfläche – etwas weniger Grip auf trockener Straße.');
    add('aqua', 'Aquaplaning', 'better', 'Ein schmalerer Reifen verdrängt Wasser leichter – mehr Reserven bei Nässe.');
    add('fuel', 'Verbrauch', 'better', 'Weniger Rollwiderstand – tendenziell geringerer Verbrauch.');
    add('winter', 'Schnee & Matsch', 'better', 'Schmalere Reifen sind im Winter meist die bessere Wahl.');
  }

  if (dh < 0) {
    add('steer', 'Lenkpräzision', 'better', 'Eine niedrigere Flanke verformt sich weniger – direkteres Einlenken und stabileres Kurvenverhalten.');
    add('comfort', 'Komfort', 'worse', 'Weniger Flanke federt weniger – Unebenheiten kommen härter an.');
    add('rim', 'Felgenschutz', 'worse', 'Bei niedriger Flanke steigt das Risiko von Bordstein- und Schlaglochschäden an der Felge.');
  } else if (dh > 0) {
    add('steer', 'Lenkpräzision', 'worse', 'Eine höhere Flanke gibt mehr nach – das Lenkverhalten wird etwas weicher.');
    add('comfort', 'Komfort', 'better', 'Mehr Flanke federt besser – angenehmer auf schlechten Straßen.');
    add('rim', 'Felgenschutz', 'better', 'Mehr Gummi zwischen Felge und Bordstein schützt vor Schäden.');
  }

  if (dd > 0) {
    add('brake', 'Bremsanlage', 'better', 'Größere Felgen bieten Platz für größere Bremsscheiben und Sättel.');
    add('cost', 'Kosten', 'worse', 'Größere Felgen und Niederquerschnittsreifen sind meist teurer.');
    add('weight', 'Gewicht', 'worse', 'Größere Räder sind meist schwerer – mehr ungefederte Masse.');
  } else if (dd < 0) {
    add('brake', 'Bremsanlage', 'worse', 'Prüfen, ob die kleinere Felge über die Bremse passt – besonders bei großen Bremsanlagen.');
    add('cost', 'Kosten', 'better', 'Kleinere Felgen und höhere Flanken sind meist günstiger – beliebt für Winterräder.');
    add('weight', 'Gewicht', 'better', 'Kleinere Räder sind meist leichter.');
  }
  return out;
}

export const wheelLabel = (w: Pick<Wheel, 'width' | 'height' | 'diameter' | 'rimWidth' | 'et'>) =>
  `${w.width}/${w.height} R${w.diameter} · ${String(w.rimWidth).replace('.', ',')}J ET${w.et}`;
