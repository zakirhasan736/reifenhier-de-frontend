'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import PhotoCarScene from './PhotoCarScene';
import { carPhotoById, findCarPhoto, loadCarPhotos, type CarPhoto } from '@/libs/carPhotos';

/**
 * Live preview: the real wheel photo placed in both arches of a drawn
 * side-view car. Reifexa's own vector cars (no licensed car photos):
 * six body types, any paint colour, wheel scaled to its rim size.
 * Symbolic — shows the look, not an exact fitment.
 */

export type BodyType = 'kleinwagen' | 'kompakt' | 'limousine' | 'kombi' | 'suv' | 'van';

export const BODY_LABEL: Record<BodyType, string> = {
  kleinwagen: 'Kleinwagen',
  kompakt: 'Kompakt',
  limousine: 'Limousine',
  kombi: 'Kombi',
  suv: 'SUV',
  van: 'Van',
};

export const PAINTS = [
  { name: 'Weiß', hex: '#F4F5F7' },
  { name: 'Silber', hex: '#B9BEC7' },
  { name: 'Grau', hex: '#5B6270' },
  { name: 'Schwarz', hex: '#1C1E24' },
  { name: 'Blau', hex: '#2F55D4' },
  { name: 'Rot', hex: '#C5262E' },
  { name: 'Grün', hex: '#2F6B4F' },
  { name: 'Sand', hex: '#C8B48E' },
];

/** Guess the body type from a model name (VW Tiguan → SUV, Passat Variant → Kombi …). */
export function guessBody(model = ''): BodyType {
  const m = model.toLowerCase();
  if (/variant|touring|avant|kombi|estate|sportswagon|sports tourer|break|t-modell|caravan|shooting/.test(m)) return 'kombi';
  if (/touran|sharan|zafira|v-klasse|vito|multivan|t[5-7]\b|transporter|caddy|berlingo|rifter|s-max|galaxy|alhambra|scenic|c4 picasso|2er active|b-klasse/.test(m)) return 'van';
  if (/tiguan|touareg|t-roc|t-cross|taigo|q[2-8]|x[1-7]\b|gl[abces]|eqa|eqb|kuga|puma|ecosport|tucson|kona|sportage|niro|qashqai|juke|x-trail|rav|c-hr|cx-|3008|2008|5008|captur|kadjar|duster|mokka|grandland|crossland|ateca|arona|tarraco|karoq|kodiaq|kamiq|xc|evoque|discovery|defender|macan|cayenne|model y|id\.4|id\.5|enyaq|ix|e-tron|outlander|vitara|blazer|tahoe|explorer|wrangler|compass|renegade/.test(m)) return 'suv';
  if (/up!|polo|fabia|ibiza|corsa|clio|208\b|fiesta|yaris|i10|i20|picanto|rio|micra|swift|500|panda|twingo|aygo|c1\b|mini|smart|sandero|fox|lupo|ka\b/.test(m)) return 'kleinwagen';
  if (/passat|arteon|a[4-8]\b|3er|5er|7er|c-klasse|e-klasse|s-klasse|cla|insignia|mondeo|octavia|superb|model 3|model s|camry|accord|c5\b|508\b|talisman|giulia|xe\b|xf\b|s60|s90|is\b|es\b|ls\b/.test(m)) return 'limousine';
  return 'kompakt';
}

type Shape = {
  w: number; // drawing width
  ground: number;
  front: number; // front wheel centre x
  rear: number; // rear wheel centre x
  tyreR: number; // tyre radius (px) at reference size
  body: string; // body outline (arches cut later)
  glass: string;
  belt: number; // beltline y (door handle height)
  doors: number[]; // door split x
  light: { head: [number, number]; tail: [number, number] };
};

/** Hand-tuned outlines in a 1000×400 box, front of the car on the LEFT. */
const SHAPES: Record<BodyType, Shape> = {
  kleinwagen: {
    w: 1000, ground: 352, front: 260, rear: 715, tyreR: 60, belt: 232, doors: [470],
    body: 'M150,318 C140,300 142,262 158,248 L210,228 C260,214 300,208 340,204 L392,140 C410,120 430,112 470,110 L660,108 C700,108 726,118 744,140 L800,214 C818,236 830,262 832,292 L828,318 Z',
    glass: 'M356,206 L404,146 C418,128 436,122 466,121 L560,120 L560,206 Z M572,120 L656,119 C690,119 712,128 726,148 L770,206 L572,206 Z',
    light: { head: [162, 252], tail: [820, 230] },
  },
  kompakt: {
    w: 1000, ground: 352, front: 240, rear: 760, tyreR: 62, belt: 228, doors: [470, 640],
    body: 'M120,318 C110,300 112,262 128,246 L190,224 C250,208 300,202 350,198 L430,132 C450,116 474,108 510,107 L720,106 C760,106 784,116 800,136 L872,212 C890,232 900,262 902,292 L898,318 Z',
    glass: 'M366,200 L438,140 C456,126 478,119 508,118 L620,117 L620,200 Z M632,117 L716,116 C748,116 770,124 784,142 L842,200 L632,200 Z',
    light: { head: [134, 248], tail: [888, 226] },
  },
  limousine: {
    w: 1000, ground: 352, front: 236, rear: 772, tyreR: 62, belt: 230, doors: [478, 650],
    body: 'M104,318 C96,300 98,264 114,250 L180,228 C250,212 310,206 360,202 L448,136 C468,120 494,112 528,111 L690,110 C724,110 748,118 770,136 L826,186 C860,190 900,196 924,206 C936,224 940,262 938,294 L932,318 Z',
    glass: 'M376,204 L456,144 C474,130 496,123 526,122 L626,121 L626,204 Z M638,121 L688,121 C718,121 738,128 756,144 L806,190 L800,204 L638,204 Z',
    light: { head: [118, 252], tail: [926, 214] },
  },
  kombi: {
    w: 1000, ground: 352, front: 236, rear: 772, tyreR: 62, belt: 230, doors: [478, 650],
    body: 'M104,318 C96,300 98,264 114,250 L180,228 C250,212 310,206 360,202 L448,136 C468,120 494,112 528,111 L860,110 C886,110 902,120 910,140 L930,206 C940,228 942,262 940,294 L934,318 Z',
    glass: 'M376,204 L456,144 C474,130 496,123 526,122 L626,121 L626,204 Z M638,121 L760,121 L760,204 L638,204 Z M772,121 L852,121 C872,121 884,128 890,144 L906,204 L772,204 Z',
    light: { head: [118, 252], tail: [928, 220] },
  },
  suv: {
    w: 1000, ground: 352, front: 238, rear: 770, tyreR: 72, belt: 210, doors: [480, 650],
    body: 'M108,300 C100,282 100,236 116,218 L180,196 C240,180 300,174 350,170 L432,104 C452,88 476,82 510,81 L820,80 C850,80 870,90 880,110 L916,180 C930,204 936,242 934,276 L928,300 Z',
    glass: 'M366,172 L440,112 C458,98 480,92 508,92 L620,91 L620,172 Z M632,91 L756,91 L756,172 L632,172 Z M768,91 L816,91 C840,91 856,98 864,116 L890,172 L768,172 Z',
    light: { head: [122, 222], tail: [922, 194] },
  },
  van: {
    w: 1000, ground: 352, front: 230, rear: 778, tyreR: 64, belt: 220, doors: [440, 660],
    body: 'M100,316 C92,298 94,256 110,240 L160,214 C200,198 240,190 280,186 L380,96 C400,78 426,70 462,69 L870,68 C900,68 918,80 924,104 L938,200 C944,230 946,264 944,294 L938,316 Z',
    glass: 'M298,188 L388,106 C404,90 428,82 460,82 L540,81 L540,188 Z M552,81 L700,81 L700,188 L552,188 Z M712,81 L862,81 C886,81 900,90 906,108 L918,188 L712,188 Z',
    light: { head: [112, 244], tail: [936, 200] },
  },
};

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

export function CarScene({
  image,
  body = 'kompakt',
  paint = PAINTS[4].hex,
  rimInch = 17,
  tyreOuterMm,
  className = '',
  label,
}: {
  image?: string;
  body?: BodyType;
  paint?: string;
  rimInch?: number;
  /** overall tyre diameter in mm (from the car's size); default ≈ 640 mm */
  tyreOuterMm?: number;
  className?: string;
  label?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const s = SHAPES[body];
  // Scale: reference tyre (≈ 640 mm) = shape.tyreR. Larger tyres grow a little.
  const outer = tyreOuterMm && tyreOuterMm > 450 ? tyreOuterMm : 640;
  const tyreR = s.tyreR * Math.min(1.12, Math.max(0.9, outer / 640));
  const rimR = Math.min(tyreR * 0.86, tyreR * ((rimInch * 25.4) / outer));
  const wy = s.ground - tyreR;
  const archR = tyreR + 9;
  const dark = shade(paint, -0.28);
  const light = shade(paint, 0.22);

  const wheel = (cx: number, k: string) => (
    <g key={k}>
      {/* arch shadow */}
      <circle cx={cx} cy={wy} r={archR} fill="#0E0F12" />
      {/* tyre */}
      <circle cx={cx} cy={wy} r={tyreR} fill="#16171A" />
      <circle cx={cx} cy={wy} r={tyreR - 3} fill="none" stroke="#2A2C33" strokeWidth={3} />
      <circle cx={cx} cy={wy} r={(tyreR + rimR) / 2} fill="none" stroke="#202228" strokeWidth={tyreR - rimR - 6} />
      {/* rim photo */}
      {image ? (
        <>
          <clipPath id={`${uid}-c-${k}`}>
            <circle cx={cx} cy={wy} r={rimR} />
          </clipPath>
          <circle cx={cx} cy={wy} r={rimR} fill="#E6E9EF" />
          <image
            href={image}
            x={cx - rimR * 1.08}
            y={wy - rimR * 1.08}
            width={rimR * 2.16}
            height={rimR * 2.16}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${uid}-c-${k})`}
          />
        </>
      ) : (
        <circle cx={cx} cy={wy} r={rimR} fill="#9AA3AF" />
      )}
      <circle cx={cx} cy={wy} r={rimR} fill={`url(#${uid}-rimshade)`} />
    </g>
  );

  return (
    <svg viewBox={`40 40 ${s.w - 80} 340`} className={`h-auto w-full ${className}`} role="img" aria-label={label || `Vorschau ${BODY_LABEL[body]}`}>
      <defs>
        <linearGradient id={`${uid}-paint`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.45" stopColor={paint} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3B4A63" />
          <stop offset="0.6" stopColor="#1B2332" />
          <stop offset="1" stopColor="#2C3A52" />
        </linearGradient>
        <radialGradient id={`${uid}-rimshade`} cx="0.5" cy="0.35" r="0.65">
          <stop offset="0.7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
        <radialGradient id={`${uid}-floor`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <mask id={`${uid}-arches`}>
          <rect x="0" y="0" width={s.w} height="400" fill="#fff" />
          <circle cx={s.front} cy={wy} r={archR} fill="#000" />
          <circle cx={s.rear} cy={wy} r={archR} fill="#000" />
        </mask>
      </defs>

      {/* floor shadow */}
      <ellipse cx={(s.front + s.rear) / 2} cy={s.ground + 4} rx={(s.rear - s.front) / 2 + 170} ry={16} fill={`url(#${uid}-floor)`} />

      {/* wheels behind the body */}
      {wheel(s.front, 'f')}
      {wheel(s.rear, 'r')}

      {/* body with arch cut-outs */}
      <g mask={`url(#${uid}-arches)`}>
        <path d={s.body} fill={`url(#${uid}-paint)`} stroke={dark} strokeWidth={2} />
        {/* lower sill */}
        <rect x={s.front - 40} y={s.ground - tyreR * 0.62} width={s.rear - s.front + 80} height={10} fill={dark} opacity={0.45} />
        {/* door lines + handles */}
        {s.doors.map(x => (
          <g key={x}>
            <line x1={x} y1={s.belt - 26} x2={x} y2={s.ground - tyreR * 0.6} stroke={dark} strokeWidth={2} opacity={0.6} />
            <rect x={x + 40} y={s.belt} width={34} height={7} rx={3.5} fill={dark} opacity={0.55} />
          </g>
        ))}
        {/* shoulder highlight */}
        <path d={`M${s.front - 80},${s.belt - 8} L${s.rear + 100},${s.belt - 18}`} stroke="#fff" strokeOpacity={0.28} strokeWidth={3} />
      </g>
      {/* arch lips */}
      <path d={`M${s.front - archR},${wy} A${archR},${archR} 0 0 1 ${s.front + archR},${wy}`} fill="none" stroke={dark} strokeWidth={4} />
      <path d={`M${s.rear - archR},${wy} A${archR},${archR} 0 0 1 ${s.rear + archR},${wy}`} fill="none" stroke={dark} strokeWidth={4} />
      {/* glass */}
      <path d={s.glass} fill={`url(#${uid}-glass)`} stroke="#0E1320" strokeWidth={2} />
      {/* lights + mirror */}
      <ellipse cx={s.light.head[0]} cy={s.light.head[1]} rx={22} ry={9} fill="#F5F7FF" stroke={dark} strokeWidth={1.5} />
      <rect x={s.light.tail[0] - 10} y={s.light.tail[1] - 8} width={16} height={22} rx={4} fill="#C5262E" stroke={dark} strokeWidth={1.5} />
    </svg>
  );
}

/** Preview with body type + paint pickers. Remembers the choice per visitor. */
export default function WheelPreview({
  image,
  rimInch,
  title,
  carLabel,
  defaultBody,
  tyreOuterMm,
  compact = false,
}: {
  image?: string;
  rimInch: number;
  title?: string;
  carLabel?: string;
  defaultBody?: BodyType;
  tyreOuterMm?: number;
  compact?: boolean;
}) {
  const [body, setBody] = useState<BodyType>(defaultBody || 'kompakt');
  const [paint, setPaint] = useState(PAINTS[4].hex);
  const [car, setCar] = useState(carLabel || '');
  const [photoId, setPhotoId] = useState<string>('');
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photos, setPhotos] = useState<CarPhoto[]>([]);
  const photo = photoFailed ? undefined : photos.find(p => p.id === photoId);

  useEffect(() => {
    let alive = true;
    loadCarPhotos().then(list => {
      if (!alive || !list.length) return;
      setPhotos(list);
      try {
        const saved = JSON.parse(localStorage.getItem('rx_preview') || 'null');
        const myCar = JSON.parse(localStorage.getItem('rx_my_car') || 'null');
        // the visitor's own car wins; otherwise the photo they picked last time
        const mine = carLabel ? findCarPhoto('', carLabel) : myCar ? findCarPhoto(myCar.make, myCar.model) : undefined;
        if (mine) setPhotoId(mine.id);
        else if (saved?.photo && carPhotoById(saved.photo)) setPhotoId(saved.photo);
      } catch {
        /* ignore */
      }
    });
    return () => {
      alive = false;
    };
  }, [carLabel]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('rx_preview') || 'null');
      if (saved?.paint) setPaint(saved.paint);
      const myCar = JSON.parse(localStorage.getItem('rx_my_car') || 'null');
      if (!carLabel && myCar?.make && myCar?.model) {
        // a known car decides the body (Tiguan → SUV), so label and drawing match
        setCar(`${myCar.make} ${myCar.model}`);
        if (!defaultBody) setBody(guessBody(myCar.model));
      } else if (!defaultBody && saved?.body && saved.body in SHAPES) {
        setBody(saved.body);
      }
    } catch {
      /* ignore */
    }
  }, [defaultBody, carLabel]);

  useEffect(() => {
    try {
      localStorage.setItem('rx_preview', JSON.stringify({ body, paint, photo: photoId }));
    } catch {
      /* ignore */
    }
  }, [body, paint, photoId]);

  const scene = useMemo(
    () => <CarScene image={image} body={body} paint={paint} rimInch={rimInch} tyreOuterMm={tyreOuterMm} label={title ? `${title} am ${BODY_LABEL[body]}` : undefined} />,
    [image, body, paint, rimInch, tyreOuterMm, title],
  );

  return (
    <div className="min-w-0">
      <div className="relative overflow-hidden rounded-[18px] bg-[linear-gradient(180deg,#F7F8FB_0%,#E9ECF3_100%)] px-2 pb-2 pt-4">
        {photo ? (
          <PhotoCarScene photo={photo} image={image} rimInch={rimInch} label={title ? `${title} am ${photo.make} ${photo.model}` : undefined} onError={() => setPhotoFailed(true)} />
        ) : null}
        {!photo && car ? (
          <span className="absolute left-3 top-3 rounded-full bg-mono-0/90 px-2.5 py-1 text-[12px] font-semibold text-[#16171A] shadow-sm">
            {car} · {BODY_LABEL[body]}
          </span>
        ) : null}
        {photo ? null : scene}
        {photo ? null : <span className="absolute bottom-2 right-3 text-[10.5px] text-[#6B6E76]">Symbolische Darstellung · {rimInch} Zoll</span>}
      </div>
      {photos.length ? (
        <label className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-[#3A4050]">
          <span className="shrink-0">Echtes Auto:</span>
          <select
            value={photo ? photo.id : ''}
            onChange={e => {
              setPhotoFailed(false);
              setPhotoId(e.target.value);
              const p = carPhotoById(e.target.value);
              if (p) setBody(p.body);
            }}
            className="min-w-0 flex-1 rounded-[10px] border border-[#DADFE8] bg-mono-0 px-2.5 py-1.5 text-[13px] font-medium"
          >
            <option value="">Zeichnung (Karosserie wählen)</option>
            {photos.map(p => (
              <option key={p.id} value={p.id}>
                {p.make} {p.model}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className={`mt-3 flex flex-col gap-2.5 ${compact ? '' : 'sm:flex-row sm:items-center sm:justify-between'}`}>
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]" role="radiogroup" aria-label="Karosserie">
          {(Object.keys(BODY_LABEL) as BodyType[]).map(b => (
            <button
              key={b}
              type="button"
              role="radio"
              aria-checked={!photo && body === b}
              onClick={() => {
                setBody(b);
                setCar('');
                setPhotoId('');
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold ${!photo && body === b ? 'bg-[#16171A] text-mono-0' : 'bg-[#F2F4F8] text-[#3A4050]'}`}
            >
              {BODY_LABEL[b]}
            </button>
          ))}
        </div>
        <div className={`flex gap-1.5 ${photo ? 'hidden' : ''}`} role="radiogroup" aria-label="Lackfarbe">
          {PAINTS.map(p => (
            <button
              key={p.hex}
              type="button"
              role="radio"
              aria-checked={paint === p.hex}
              aria-label={p.name}
              title={p.name}
              onClick={() => setPaint(p.hex)}
              className={`h-7 w-7 rounded-full border border-black/15 ${paint === p.hex ? 'ring-2 ring-primary-100 ring-offset-2' : ''}`}
              style={{ background: p.hex }}
            >
              {/* text keeps it out of the global button:empty { display:none } rule */}
              <span className="sr-only">{p.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
