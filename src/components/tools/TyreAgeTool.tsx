'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ageAdvice, tyreAge } from '@/libs/tyreAge';
import { num } from '@/libs/priceIndex';

const SEASONS = ['Winterreifen', 'Sommerreifen', 'Ganzjahresreifen'] as const;
const LOOK = { ok: 'border-[#1F7A3A] bg-[#F1F9F3] text-[#1F7A3A]', check: 'border-[#F0C9A8] bg-[#FFF7F0] text-[#B4400A]', replace: 'border-[#F1B5AE] bg-[#FEF3F2] text-[#B42318]' };
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export default function TyreAgeTool() {
  const [code, setCode] = useState('');
  const [season, setSeason] = useState<(typeof SEASONS)[number]>('Winterreifen');
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);
  const digits = code.replace(/\D/g, '');
  const age = today && digits.length >= 4 ? tyreAge(digits.slice(-4), today) : today && digits.length === 3 ? tyreAge(digits, today) : null;
  const advice = age && !('error' in age) ? ageAdvice(age.years, season) : null;
  return (
    <div className="rounded-[20px] border border-[#C9D6FC] bg-[#EEF3FF] p-5 md:p-7">
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block text-[15px] font-semibold text-[#16171A]">
          Letzte vier Ziffern der DOT-Nummer
          <input value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" maxLength={24} placeholder="z. B. 2324" autoComplete="off"
            className="mt-2 block w-full rounded-[12px] border border-[#C9D6FC] bg-white px-4 py-3 text-[24px] font-semibold tabular-nums tracking-[0.12em] text-[#16171A] focus:border-primary-100 focus:outline-none" />
        </label>
        <fieldset>
          <legend className="text-[15px] font-semibold text-[#16171A]">Reifenart</legend>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-[12px] bg-white p-1">
            {SEASONS.map(s => (
              <button key={s} type="button" aria-pressed={season === s} onClick={() => setSeason(s)}
                className={`min-h-[50px] cursor-pointer rounded-[9px] px-1 text-[14px] font-semibold ${season === s ? 'bg-primary-100 !text-white' : 'text-[#404042]'}`}>
                {s.replace('reifen', '').replace('Ganzjahres', 'Ganzjahr')}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div aria-live="polite">
        {age && 'error' in age ? <p className="mt-4 !text-[15px] text-[#B42318]">{age.error}</p> : null}
        {age && !('error' in age) && advice ? (
          <div className={`mt-5 rounded-[14px] border p-4 md:p-5 ${LOOK[advice.level]}`}>
            <p className="!text-[22px] font-semibold">{advice.title}</p>
            <p className="mt-1 !text-[16px] !leading-[155%] text-[#16171A]">
              Hergestellt in Woche {age.week} im Jahr {age.year} ({MONTHS[age.made.getUTCMonth()]}). Der Reifen ist {age.years < 1 ? 'weniger als ein Jahr' : `${num(age.years)} Jahre`} alt.
            </p>
            <p className="mt-1 !text-[15px] !leading-[155%] text-[#404042]">{advice.text}</p>
            {advice.level !== 'ok' ? <Link href={`/${season.toLowerCase()}`} className="mt-3 inline-block rounded-[10px] bg-primary-100 px-5 py-3 text-[15px] font-semibold !text-white">Preise für {season} vergleichen</Link> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
