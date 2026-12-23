import { buildTrend, daysBetween } from '@/libs/priceTrend';

export type BuyTiming = {
  level: 'low' | 'normal' | 'high';
  /** today's price against the average of the period, + = more expensive */
  diffPct: number;
  average: number;
  lowest: number;
  /** days really covered by our own data */
  days: number;
};

export const MIN_DAYS = 30;
const LIMIT_PCT = 3;

/**
 * Today's best price against our own price history (at most 90 days). The average is
 * weighted by days: a price that stayed for 20 days counts 20 times. Says nothing about
 * the future, and returns null with less than 30 days of data.
 */
export function buyTiming(points: unknown, current: number | null | undefined, today: string): BuyTiming | null {
  if (!(Number(current) > 0) || !Array.isArray(points) || !points.length) return null;
  const t = buildTrend(points, current, 90, today);
  if (!t || t.series.length < 2) return null;
  const days = daysBetween(t.series[0][0], today);
  if (days < MIN_DAYS) return null;
  let sum = 0;
  for (let i = 0; i < t.series.length - 1; i++) sum += t.series[i][1] * daysBetween(t.series[i][0], t.series[i + 1][0]);
  const average = sum / days;
  const diffPct = ((t.last - average) / average) * 100;
  return { level: diffPct <= -LIMIT_PCT ? 'low' : diffPct >= LIMIT_PCT ? 'high' : 'normal', diffPct, average, lowest: t.lowest, days };
}
