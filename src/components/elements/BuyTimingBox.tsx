'use client';

import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { buyTiming } from '@/libs/buyTiming';
import { eur, pct } from '@/libs/priceTrend';
import { useBerlinToday } from '@/libs/useBerlinToday';

const LOOK = {
  low: { box: 'border-[#1F7A3A] bg-[#F1F9F3]', text: 'text-[#1F7A3A]', title: 'Guter Zeitpunkt zum Kaufen', Icon: TrendingDown },
  normal: { box: 'border-[#DDE2EE] bg-[#F7F8FB]', text: 'text-[#16171A]', title: 'Normaler Preis', Icon: Minus },
  high: { box: 'border-[#F0C9A8] bg-[#FFF7F0]', text: 'text-[#B4400A]', title: 'Preis gerade höher als sonst', Icon: TrendingUp },
} as const;

/** Is today's price low, normal or high against our own history? Renders nothing without 30 days of data. */
export default function BuyTimingBox({ points, current, historyHref, alertHref, className = '' }: {
  points?: unknown;
  current?: number | null;
  historyHref: string;
  /** only when the page has a price alert */
  alertHref?: string;
  className?: string;
}) {
  const newest = Array.isArray(points) && points.length ? String((points as unknown[][])[points.length - 1]?.[0] ?? '') : '';
  const today = useBerlinToday(newest || null);
  const t = today ? buyTiming(points, current, today) : null;
  if (!t) return null;
  const { box, text, title, Icon } = LOOK[t.level];
  return (
    <div className={`rounded-[12px] border px-3.5 py-3 font-secondary ${box} ${className}`}>
      <p className={`flex items-center gap-2 !text-[15px] font-semibold ${text}`}><Icon size={18} className="shrink-0" /> {title}</p>
      <p className="mt-1 !text-[13.5px] !leading-[145%] text-[#404042]">
        {t.level === 'normal'
          ? `Fast gleich wie der Durchschnitt der letzten ${t.days} Tage (${eur(t.average)} €).`
          : `${pct(t.diffPct)} ${t.level === 'low' ? 'unter' : 'über'} dem Durchschnitt der letzten ${t.days} Tage (${eur(t.average)} €).`}{' '}
        Tiefster Preis: {eur(t.lowest)} €.
      </p>
      <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 !text-[13px] font-semibold">
        <a href={historyHref} className="!text-primary-100 hover:underline">Preisverlauf ansehen</a>
        {alertHref && t.level !== 'low' ? <a href={alertHref} className="!text-primary-100 hover:underline">Preisalarm einschalten</a> : null}
      </p>
    </div>
  );
}
