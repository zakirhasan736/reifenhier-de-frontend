'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Gift, PartyPopper, X } from 'lucide-react';
import { holidayOf, type Holiday } from '@/libs/holiday';

const KEY = 'rx_holiday_closed';
/** Lists and guides only: on product pages nothing may push the price down. */
const PAGES = /^\/(produkte|winterreifen|ganzjahresreifen|sommerreifen|felgen|artikel|reifen)\/?$/;

/** One slim line under the header that leads to the festive offers on the homepage. */
export default function HolidayStrip({ holiday: fromServer }: { holiday: Holiday | null }) {
  const pathname = usePathname() || '/';
  // rendered by the server (no jump while loading), checked again in the browser:
  // a cached page must not greet for Christmas in January
  const [holiday, setHoliday] = useState<Holiday | null>(fromServer);

  useEffect(() => {
    const h = holidayOf();
    let closed: string | null = null;
    try { closed = localStorage.getItem(KEY); } catch { /* private mode */ }
    setHoliday(h && closed !== h ? h : null);
  }, []);

  if (!holiday || !PAGES.test(pathname)) return null;
  const close = () => {
    try { localStorage.setItem(KEY, holiday); } catch { /* private mode */ }
    setHoliday(null);
  };
  const Icon = holiday === 'christmas' ? Gift : PartyPopper;

  return (
    <div className="custom-container pt-3">
      <div className={`sl-white flex items-center gap-1 rounded-[14px] pl-4 pr-1 ${holiday === 'christmas' ? 'bg-[#0F3029]' : 'bg-[#161A45]'}`}>
        <Link href="/#festtage" className="flex min-h-[48px] flex-1 items-center gap-3 py-2">
          <Icon size={18} color="#FFD479" className="shrink-0" aria-hidden />
          <span className="text-[14px] leading-[140%]">
            <strong>{holiday === 'christmas' ? 'Frohe Weihnachten!' : 'Gutes neues Jahr!'}</strong>{' '}
            <span className="underline underline-offset-2">Reifen ansehen, die gerade günstiger sind</span>
          </span>
        </Link>
        <button type="button" onClick={close} aria-label="Hinweis schließen" className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px]">
          <X size={18} color="#fff" />
        </button>
      </div>
    </div>
  );
}
