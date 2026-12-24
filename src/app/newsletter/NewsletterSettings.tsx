'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001').replace(/\/$/, '');

type Settings = { weekly: boolean; monthly: boolean; size: string };
type Answer = { success: boolean; message?: string; token?: string; settings?: Settings; sizes?: string[] };

async function post(path: string, body: object): Promise<Answer> {
  try {
    const res = await fetch(`${API}/api/newsletter/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return (await res.json()) as Answer;
  } catch {
    return { success: false, message: 'Keine Verbindung. Bitte versuchen Sie es später noch einmal.' };
  }
}

/** Opened from an email: confirms the sign-up (?confirm=) or shows the settings (?token=). */
export default function NewsletterSettings() {
  const [title, setTitle] = useState('Newsletter');
  const [message, setMessage] = useState('Einen Moment …');
  const [token, setToken] = useState('');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [sizes, setSizes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const q = new URLSearchParams(window.location.search);
    const confirm = q.get('confirm');
    const manage = q.get('token');
    // the personal link does not stay in the address bar
    window.history.replaceState(null, '', window.location.pathname);
    (async () => {
      if (!confirm && !manage) {
        setMessage('Bitte öffnen Sie den Link aus unserer E-Mail. Anmelden können Sie sich unten auf dieser Seite.');
        return;
      }
      const data = confirm ? await post('confirm', { token: confirm }) : await post('settings', { token: manage });
      if (!data.success || !data.settings) {
        setTitle('Das hat nicht geklappt');
        setMessage(`${data.message || 'Der Link ist ungültig.'} Sie können sich unten auf dieser Seite neu anmelden.`);
        return;
      }
      setToken(confirm ? data.token || '' : manage || '');
      setSettings(data.settings);
      setSizes(data.sizes || []);
      setTitle(confirm ? 'Anmeldung bestätigt' : 'Ihre Einstellungen');
      setMessage(confirm ? 'Danke! Wenn Sie Ihre Reifengröße angeben, stehen passende Reifen in jeder E-Mail ganz oben.' : 'Was möchten Sie von uns bekommen?');
    })();
  }, []);

  const save = async () => {
    if (!settings) return;
    setBusy(true);
    const data = await post('settings', { token, ...settings });
    setBusy(false);
    setMessage(data.success ? 'Gespeichert.' : data.message || 'Das hat nicht geklappt.');
  };

  const leave = async () => {
    setBusy(true);
    const data = await post('unsubscribe', { token });
    setBusy(false);
    if (data.success) {
      setSettings(null);
      setTitle('Abgemeldet');
    }
    setMessage(data.message || 'Das hat nicht geklappt.');
  };

  const options = settings?.size && !sizes.includes(settings.size) ? [settings.size, ...sizes] : sizes;
  const row = 'flex cursor-pointer items-start gap-3 rounded-[14px] border border-[#E6E9F0] p-4';

  return (
    <div className="custom-container py-12 md:py-20">
      <section className="mx-auto max-w-[560px] rounded-[22px] border border-[#E6E9F0] bg-white p-6 md:p-8">
        <h1 className="font-primary text-[26px] font-bold leading-[120%] text-[#16171A]">{title}</h1>
        <p className="mt-2 text-[16px] leading-[150%] text-[#5B6270]" role="status">{message}</p>
        {settings && (
          <>
            <div className="mt-6 grid gap-3">
              <label className={row}>
                <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#2443C9]" checked={settings.weekly} onChange={e => setSettings({ ...settings, weekly: e.target.checked })} />
                <span className="text-[15px] leading-[145%] text-[#5B6270]"><strong className="block text-[#16171A]">Jede Woche</strong>Reifen, deren Preis gefallen ist, und was andere gerade vergleichen</span>
              </label>
              <label className={row}>
                <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#2443C9]" checked={settings.monthly} onChange={e => setSettings({ ...settings, monthly: e.target.checked })} />
                <span className="text-[15px] leading-[145%] text-[#5B6270]"><strong className="block text-[#16171A]">Einmal im Monat</strong>Preisentwicklung, beliebte Reifen und Felgen, neue Ratgeber</span>
              </label>
            </div>
            <label htmlFor="newsletter-size" className="mt-5 block text-[15px] font-bold text-[#16171A]">Meine Reifengröße (freiwillig)</label>
            <select
              id="newsletter-size"
              value={settings.size}
              onChange={e => setSettings({ ...settings, size: e.target.value })}
              className="mt-2 h-[50px] w-full rounded-[12px] border border-[#CDD3DF] bg-white px-3 text-[16px] text-[#16171A]"
            >
              <option value="">Keine Angabe</option>
              {options.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button type="button" onClick={save} disabled={busy} className="mt-6 h-[52px] w-full cursor-pointer rounded-[14px] bg-[#2443C9] text-[16px] font-bold disabled:opacity-60">
              <span className="!text-white">Speichern</span>
            </button>
            <button type="button" onClick={leave} disabled={busy} className="mt-3 min-h-[44px] w-full cursor-pointer text-[15px] text-[#5B6270] underline underline-offset-2">
              Alles abbestellen
            </button>
          </>
        )}
        {!settings && title === 'Abgemeldet' && (
          <Link href="/" className="mt-5 inline-block text-[15px] font-bold text-[#2443C9] underline underline-offset-2">Zur Startseite</Link>
        )}
      </section>
    </div>
  );
}
