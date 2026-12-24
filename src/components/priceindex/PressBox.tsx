'use client';

import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

const BTN = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#C9D6FC] bg-white px-4 text-[14px] font-semibold !text-primary-100 hover:bg-[#F5F7FB]';

/** Text, graphic and numbers for editors and bloggers. */
export default function PressBox({ text, day }: { text: string; day: string }) {
  const [state, setState] = useState<'' | 'copied' | 'error'>('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\nhttps://www.reifexa.de/reifen-preisindex`);
      setState('copied');
    } catch {
      setState('error');
    }
  };
  const png = async () => {
    try {
      const svg = await fetch('/reifen-preisindex/grafik.svg').then(r => (r.ok ? r.text() : Promise.reject(new Error('no graphic'))));
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      const img = new window.Image();
      await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = url; });
      const c = document.createElement('canvas');
      c.width = 2400; c.height = 1350;
      c.getContext('2d')?.drawImage(img, 0, 0, 2400, 1350);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = `reifen-preisindex-${day}.png`;
      a.click();
      setState('');
    } catch {
      setState('error');
    }
  };
  return (
    <div>
      <p className="rounded-[12px] bg-white p-4 !text-[15px] !leading-[160%] text-[#16171A]">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2 max-sm:flex-col">
        <button type="button" onClick={copy} className={BTN}>{state === 'copied' ? <Check size={16} /> : <Copy size={16} />} {state === 'copied' ? 'Text kopiert' : 'Text kopieren'}</button>
        <button type="button" onClick={png} className={BTN}><Download size={16} /> Grafik als PNG</button>
        <a href="/reifen-preisindex/daten.csv" className={BTN}><Download size={16} /> Zahlen als CSV</a>
      </div>
      {state === 'error' ? <p role="status" className="mt-2 text-[14px] text-[#B42318]">Das hat nicht geklappt. Bitte noch einmal versuchen.</p> : null}
    </div>
  );
}
