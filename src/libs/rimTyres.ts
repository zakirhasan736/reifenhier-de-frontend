/**
 * Common tyre sizes and the rim widths (inch) they may be mounted on, after the ETRTO
 * tables. Only a first filter: the vehicle papers and the wheel's certificate decide.
 */
const RIM_RANGE: Record<string, [number, number]> = {
  '175/65 R14': [5, 6], '185/65 R15': [5, 6.5], '185/60 R15': [5, 6.5], '195/65 R15': [5.5, 7],
  '195/55 R16': [5.5, 7], '205/55 R16': [5.5, 7.5], '205/60 R16': [5.5, 7.5], '215/60 R16': [6, 7.5], '215/65 R16': [6, 7.5],
  '225/45 R17': [7, 8.5], '225/50 R17': [6, 8], '215/55 R17': [6, 7.5], '225/40 R18': [7.5, 9], '225/45 R18': [7, 8.5], '235/55 R18': [6.5, 8.5],
};

export const normSize = (s: string) => {
  const m = /(\d{3})\s*\/\s*(\d{2})\s*Z?R\s*(\d{2})/i.exec(s || '');
  return m ? `${m[1]}/${m[2]} R${m[3]}` : '';
};

export function tyreSizesForRim(width: number, diameter: number): string[] {
  return Object.entries(RIM_RANGE).filter(([size, [lo, hi]]) => size.endsWith(`R${diameter}`) && width >= lo && width <= hi).map(([size]) => size);
}
