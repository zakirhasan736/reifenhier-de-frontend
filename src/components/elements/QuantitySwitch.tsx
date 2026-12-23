'use client';

import { QUANTITIES } from '@/libs/setPrice';
import { setQuantity, useQuantity } from '@/libs/useQuantity';

/** Switch above the cards: price for 1, 2 or 4 tyres/wheels with shipping. */
export default function QuantitySwitch({ unit = 'Reifen', className = '' }: { unit?: 'Reifen' | 'Felgen'; className?: string }) {
  const qty = useQuantity();
  const one = unit === 'Felgen' ? 'Felge' : 'Reifen';
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 font-secondary ${className}`}>
      <div role="group" aria-label="Preise anzeigen für" className="inline-grid grid-cols-3 gap-1 rounded-[12px] bg-[#EEF1F8] p-1 max-sm:w-full">
        {QUANTITIES.map(q => (
          <button
            key={q}
            type="button"
            aria-pressed={qty === q}
            onClick={() => setQuantity(q)}
            className={`min-h-10 cursor-pointer whitespace-nowrap rounded-[9px] px-3.5 text-[14px] font-semibold transition-colors ${
              qty === q ? 'bg-mono-0 text-primary-100 shadow-[0_1px_3px_rgba(16,24,40,0.14)]' : 'text-[#404042] hover:text-[#16171A]'
            }`}
          >
            {q} {q === 1 ? one : unit}
          </button>
        ))}
      </div>
      <span className="text-[13px] text-[#5A5B61]">{qty === 1 ? `Preis pro ${one}` : 'Preise mit Versand aufs deutsche Festland'}</span>
    </div>
  );
}
