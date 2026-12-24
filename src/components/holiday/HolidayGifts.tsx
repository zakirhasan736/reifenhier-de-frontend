import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookOpen, Truck } from 'lucide-react';
import { formatEuro } from '@/libs/money';
import { modelName, type PriceDrops } from '@/libs/priceDrops';
import { deliveryNote, shopLabel, sizeLabel, type Holiday } from '@/libs/holiday';
import css from './holiday.module.css';

export type Guide = { slug: string; title: string; text: string };

const TEXT: Record<Holiday, { small: string; title: string; text: string }> = {
  christmas: {
    small: 'Frohe Weihnachten von Reifexa',
    title: 'Diese Winterreifen sind gerade günstiger',
    text: 'Keine erfundenen Rabatte: Jeder Preis hier ist der niedrigste der letzten 30 Tage.',
  },
  newyear: {
    small: 'Gutes neues Jahr von Reifexa',
    title: 'Mit günstigeren Reifen ins neue Jahr',
    text: 'Keine erfundenen Rabatte: Jeder Preis hier ist der niedrigste der letzten 30 Tage.',
  },
};
const FLAKES = Array.from({ length: 22 }, (_, i) => ({ left: (i * 37) % 100, size: 2 + (i % 3) * 1.5, time: 11 + ((i * 5) % 9), delay: -((i * 3) % 17) }));
/** left %, top %, size: beside the text, never on it */
const SPARKS = [[82, 2, 84], [70, 9, 64], [94, 46, 58], [49, 60, 60]];

/** Garland with lights: one curve, stretched over the whole width. */
function Garland({ holiday }: { holiday: Holiday }) {
  const colours = holiday === 'christmas' ? ['#FFD479', '#F26B5E', '#FFF3D6'] : ['#FFD479', '#8FA2FF', '#FFF3D6'];
  const y = (x: number) => 14 + 13 * Math.sin((x / 300) * Math.PI) ** 2;
  return (
    <svg viewBox="0 0 1200 44" preserveAspectRatio="xMidYMin slice" className="absolute inset-x-0 top-0 h-11 w-full" aria-hidden>
      <path d={`M0 ${y(0)} ${Array.from({ length: 120 }, (_, i) => `L${(i + 1) * 10} ${y((i + 1) * 10).toFixed(1)}`).join(' ')}`} fill="none" stroke={holiday === 'christmas' ? '#5E8F77' : '#6C74B8'} strokeWidth="2.5" />
      {Array.from({ length: 30 }, (_, i) => 20 + i * 40).map((x, i) => (
        <circle key={x} className={css.light} cx={x} cy={y(x) + 6} r="4" fill={colours[i % 3]} />
      ))}
    </svg>
  );
}

/** Homepage: real tyres with a real price drop hang as baubles on a garland, plus two guides. */
export default function HolidayGifts({ holiday, drops, guides, now }: { holiday: Holiday; drops: PriceDrops | null; guides: Guide[]; now: Date }) {
  const t = TEXT[holiday];
  const note = deliveryNote(now);
  const list = (drops?.drops || []).slice(0, 4);
  if (!list.length && !guides.length) return null;
  const season = drops?.category || 'Winterreifen';
  const href = { Winterreifen: '/winterreifen', Sommerreifen: '/sommerreifen', Ganzjahresreifen: '/ganzjahresreifen' }[season] || '/produkte';

  return (
    <section id="festtage" className="custom-container scroll-mt-24 pt-10 md:pt-14" aria-labelledby="festtage-title">
      <div className={`${css.sky} ${css[holiday]} sl-white px-4 pb-6 pt-16 sm:px-6 md:px-10 md:pb-9 md:pt-20`}>
        <Garland holiday={holiday} />
        {holiday === 'christmas'
          ? FLAKES.map((f, i) => <span key={i} aria-hidden className={css.flake} style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.time}s`, animationDelay: `${f.delay}s` }} />)
          : SPARKS.map(([left, top, size], i) => (
              <svg key={left} aria-hidden className={`${css.spark} ${i === 0 || i === 3 ? '' : 'max-md:hidden'}`} viewBox="0 0 100 100" width={size} height={size} style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${i * 1.2}s` }}>
                {Array.from({ length: 12 }, (_, k) => <line key={k} x1="50" y1="22" x2="50" y2="4" stroke={i % 2 ? '#FFD479' : '#A9B6FF'} strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${k * 30} 50 50)`} />)}
              </svg>
            ))}

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[840px]">
            <p className="!text-[14px] font-semibold !leading-[140%] !tracking-normal !text-[#FFD479]">{t.small}</p>
            <h2 id="festtage-title" className="mt-1.5 font-primary text-[25px] font-bold leading-[118%] [text-wrap:balance] md:text-[36px]">{list.length ? t.title : t.small}</h2>
            {list.length ? <p className="mt-2 !text-[15px] !leading-[155%] !tracking-normal opacity-85 md:!text-[16px]">{t.text}</p> : null}
          </div>
          {list.length ? (
            <Link href={href} className="group hidden min-h-[48px] shrink-0 items-center gap-2 rounded-[14px] bg-[#FFD479] px-5 text-[15px] font-bold lg:inline-flex">
              <span className="!text-[#241A02]">Alle {season} vergleichen</span>
              <ArrowRight size={17} color="#241A02" className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : null}
        </div>

        {list.length ? (
          <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 md:gap-x-5">
            {list.map((d, i) => {
              const image = Array.isArray(d.product_image) ? d.product_image[0] : d.product_image;
              const name = modelName(d).replace(/\s+\/\s+/g, ' '); // left over from "109R/107R"
              return (
                <li key={d.slug} className={i % 2 ? 'md:pt-8' : ''}>
                  <Link href={`/produkte/${d.slug}`} className={`${css.item} flex h-full flex-col items-center text-center`} aria-label={`${name} ${sizeLabel(d.size, d.product_name)}: ${formatEuro(d.now)} bei ${shopLabel(d.vendor)}, vor 30 Tagen ${formatEuro(d.before)}`}>
                    <span className={`${css.bauble} flex flex-col items-center`}>
                      <span aria-hidden className="h-6 w-px bg-white/45 md:h-8" />
                      <span aria-hidden className="h-2.5 w-4 rounded-t-[4px] bg-[#FFD479]" />
                      <span className="relative flex h-[118px] w-[118px] items-center justify-center rounded-full bg-white shadow-[inset_-10px_-12px_24px_rgba(15,23,42,0.13),0_14px_28px_-12px_rgba(0,0,0,0.6)] sm:h-[140px] sm:w-[140px] md:h-[158px] md:w-[158px]">
                        {image ? <Image src={image} alt="" width={160} height={160} className="!h-[74%] !w-[74%] object-contain mix-blend-multiply" /> : null}
                        <span className="absolute -right-1 top-1 rounded-full bg-[#C8322B] px-2 py-1 text-[13px] font-bold leading-none">−{d.percent} %</span>
                      </span>
                    </span>
                    <span className="mt-3 text-[15px] font-bold leading-[130%] [overflow-wrap:anywhere] md:text-[16px]">{name}</span>
                    <span className="text-[13px] leading-[150%] opacity-80">{sizeLabel(d.size, d.product_name)}</span>
                    <span className="mt-1 text-[21px] font-bold leading-[125%] !text-[#FFD479] md:text-[24px]">{formatEuro(d.now)}</span>
                    <span className="text-[12.5px] leading-[145%] opacity-80">vor 30 Tagen {formatEuro(d.before)}</span>
                    <span className="text-[12.5px] leading-[145%] opacity-80">bei {shopLabel(d.vendor)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}

        {list.length ? (
          <Link href={href} className="mt-6 flex min-h-[50px] items-center justify-center gap-2 rounded-[14px] bg-[#FFD479] px-5 text-[15px] font-bold lg:hidden">
            <span className="!text-[#241A02]">Alle {season} vergleichen</span>
            <ArrowRight size={17} color="#241A02" />
          </Link>
        ) : null}

        {guides.length ? (
          <ul className="mt-5 grid gap-2.5 md:mt-8 md:grid-cols-2 md:gap-4">
            {guides.map(g => (
              <li key={g.slug}>
                <Link href={`/artikel/${g.slug}`} className="group flex min-h-[64px] items-center gap-3 rounded-[16px] bg-white/[0.09] px-4 py-3 ring-1 ring-white/20 transition-colors hover:bg-white/[0.15]">
                  <BookOpen size={19} className="shrink-0" color="#FFD479" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold leading-[135%]">{g.title}</span>
                    <span className="block text-[13px] leading-[145%] opacity-80">{g.text}</span>
                  </span>
                  <ArrowRight size={17} className="shrink-0 opacity-80 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {note ? (
          <p className="mt-4 flex items-start gap-2 !text-[13.5px] !leading-[150%] !tracking-normal opacity-85">
            <Truck size={17} className="mt-0.5 shrink-0" aria-hidden /> <span>{note}</span>
          </p>
        ) : null}
      </div>
    </section>
  );
}
