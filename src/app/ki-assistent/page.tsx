import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/libs/seo/site';

const MCP_URL = 'https://api.reifexa.de/mcp';

export const metadata: Metadata = {
  title: { absolute: 'Reifexa im KI-Assistenten: Claude, ChatGPT & Co.' },
  description:
    'Reifenpreise direkt im KI-Chat: Verbinden Sie Reifexa mit Claude, ChatGPT oder anderen Assistenten und fragen Sie nach dem günstigsten Reifen für Ihre Größe.',
  alternates: { canonical: `${SITE_URL}/ki-assistent` },
};

const steps: { app: string; how: string[] }[] = [
  {
    app: 'Claude (claude.ai, Desktop, Mobil)',
    how: ['Einstellungen → Konnektoren → „Benutzerdefinierten Konnektor hinzufügen“', `Name: Reifexa · URL: ${MCP_URL}`, 'Im Chat fragen, z. B. „Günstigster Winterreifen 205/55 R16?“'],
  },
  {
    app: 'ChatGPT',
    how: ['Einstellungen → Apps & Konnektoren → Erweitert: Entwicklermodus aktivieren', `„Erstellen“ → Name: Reifexa · MCP-URL: ${MCP_URL} · ohne Anmeldung`, 'Im Chat Reifexa auswählen und fragen'],
  },
  {
    app: 'Cursor, VS Code, andere MCP-Clients',
    how: [`MCP-Server vom Typ „Streamable HTTP“ mit der URL ${MCP_URL} hinzufügen`, 'Keine Anmeldung nötig'],
  },
];

export default function KiAssistentPage() {
  return (
    <div className="py-10 md:py-16">
      <div className="custom-container max-w-[880px]">
        <h1 className="text-[28px] font-bold leading-tight text-[#16171A] md:text-[40px]">Reifexa im KI-Assistenten</h1>
        <p className="mt-3 text-[16px] text-[#5B5D63]">
          Fragen Sie Claude, ChatGPT oder einen anderen KI-Assistenten nach Reifen – mit den aktuellen Preisen aller Händler aus dem
          Reifexa-Vergleich. Der Assistent antwortet mit Preisen, EU-Reifenlabel und dem Link zur passenden Seite auf reifexa.de.
        </p>
        <div className="mt-6 rounded-[16px] bg-[#F2F5FF] p-4 md:p-5">
          <p className="text-[14px] font-semibold text-[#16171A]">Verbindungs-URL (MCP)</p>
          <code className="mt-1 block break-all text-[15px] text-[#2F4FD8]">{MCP_URL}</code>
          <p className="mt-2 text-[13px] text-[#5B5D63]">Kostenlos, ohne Anmeldung, nur Lesezugriff auf öffentliche Preisdaten.</p>
        </div>
        <h2 className="mt-10 text-[22px] font-semibold text-[#16171A]">So verbinden Sie Reifexa</h2>
        <ol className="mt-4 flex flex-col gap-4">
          {steps.map(s => (
            <li key={s.app} className="rounded-[16px] border border-[#E9ECF3] bg-white p-4 md:p-5">
              <p className="font-semibold text-[#16171A]">{s.app}</p>
              <ul className="mt-2 list-disc pl-5 text-[14px] text-[#3A4050]">
                {s.how.map(h => (
                  <li key={h} className="break-words">{h}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <h2 className="mt-10 text-[22px] font-semibold text-[#16171A]">Was der Assistent kann</h2>
        <ul className="mt-3 list-disc pl-5 text-[15px] leading-relaxed text-[#3A4050]">
          <li>Reifen nach Größe, Marke, Saison oder Modell suchen – günstigste zuerst</li>
          <li>Alle Händlerangebote zu einem Reifen mit Versand und Lieferzeit</li>
          <li>Überblick über eine Reifengröße: Preise je Saison und Marke</li>
          <li>Reifen zeigen, die günstiger sind als vor 30 Tagen</li>
          <li>Reifengröße berechnen (Durchmesser, Abrollumfang) und vergleichen</li>
          <li>Felgen nach Zoll und Lochkreis finden</li>
        </ul>
        <p className="mt-8 text-[14px] text-[#5B5D63]">
          Lieber selbst vergleichen? <Link href="/produkte" className="font-semibold !text-[#2F4FD8] underline">Zum Reifenvergleich</Link>
        </p>
      </div>
    </div>
  );
}
