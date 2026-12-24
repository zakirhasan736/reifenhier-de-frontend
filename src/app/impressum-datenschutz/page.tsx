import React from 'react';
import NewArticlesWrapper from '@/components/homepage/Blogs';
import { Metadata } from 'next';
import JsonLd from '@/components/seo/JsonLd';
import LegalShell from '@/components/legal/LegalShell';
import { CalendarDays, ListOrdered, ShieldCheck } from 'lucide-react';
export const metadata: Metadata = {
  title: { absolute: 'Impressum & Datenschutz | Reifexa.de' },
  description:
    'Datenschutzerklärung von Reifexa.de (Jens Kippels) – Verantwortlicher, Verarbeitungszwecke, Rechtsgrundlagen, Cookies, Webanalyse, Onlinemarketing u.v.m.',
  alternates: { canonical: 'https://www.reifexa.de/impressum-datenschutz' },
  openGraph: {
    title: 'Datenschutzerklärung – Reifexa.de',
    description:
      'Datenschutzerklärung von Reifexa.de (Jens Kippels) – Verantwortlicher, Verarbeitungszwecke, Rechtsgrundlagen, Cookies, Webanalyse, Onlinemarketing u.v.m.',
    type: 'article',
  },
  robots: { index: true, follow: true },
};
const TOC = [
  { id: 'verantwortlicher', text: 'Verantwortlicher' },
  { id: 'uebersicht', text: 'Übersicht der Verarbeitungen' },
  { id: 'rechtsgrundlagen', text: 'Maßgebliche Rechtsgrundlagen' },
  { id: 'sicherheitsmassnahmen', text: 'Sicherheitsmaßnahmen' },
  { id: 'datenuebermittlung', text: 'Übermittlung von personenbezogenen Daten' },
  { id: 'internationale-datentransfers', text: 'Internationale Datentransfers' },
  { id: 'datenspeicherung-und-loeschung', text: 'Allgemeine Informationen zur Datenspeicherung und Löschung' },
  { id: 'betroffenenrechte', text: 'Rechte der betroffenen Personen' },
  { id: 'webhosting', text: 'Bereitstellung des Onlineangebotes und Webhosting' },
  { id: 'einsatz-von-cookies', text: 'Einsatz von Cookies' },
  { id: 'blogs-und-publikationsmedien', text: 'Blogs und Publikationsmedien' },
  { id: 'kontakt-und-anfrageverwaltung', text: 'Kontakt- und Anfrageverwaltung' },
  { id: 'newsletter', text: 'Newsletter und elektronische Benachrichtigungen' },
  { id: 'webanalyse', text: 'Webanalyse, Monitoring und Optimierung' },
  { id: 'onlinemarketing', text: 'Onlinemarketing' },
  { id: 'affiliate-links', text: 'Affiliate-Programme und Affiliate-Links' },
  { id: 'kundenrezensionen', text: 'Kundenrezensionen und Bewertungsverfahren' },
  { id: 'social-media', text: 'Präsenzen in sozialen Netzwerken (Social Media)' },
  { id: 'plugins-und-inhalte', text: 'Plug-ins und eingebettete Funktionen sowie Inhalte' },
];

const PrivacyPolicy: React.FC = () => {
  return (
    <>
      <LegalShell
        current="impressum"
        title="Impressum & Datenschutz"
        intro="Wer hinter Reifexa.de steht und wie wir mit Ihren Daten umgehen – übersichtlich nach Themen gegliedert."
        meta={[
          { icon: <CalendarDays size={14} />, label: 'Stand: 9. August 2025' },
          { icon: <ListOrdered size={14} />, label: `${TOC.length} Abschnitte` },
          { icon: <ShieldCheck size={14} />, label: 'DSGVO' },
        ]}
        toc={TOC}
        numbered
      >
        {/* Verantwortlicher */}
        <section id="verantwortlicher">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">Verantwortlicher</h2>
          <p className="mt-2">
            Reifexa.de
            <br />
            Sebastian Shahvandi
            <br />
            4709
            Lookout Mountain Cv. <br />
            Austin
            Texas <br />
            78731 <br />
            United States of America
            <br />
            E-Mail:{' '}
            <a className="underline" href="mailto:info@nextcreave.com">
              info@nextcreave.com
            </a>
          </p>
        </section>

        <h2 className="mt-5 text-3xl font-bold text-secondary-100">Datenschutz</h2>

        {/* Übersicht der Verarbeitungen */}
        <section id="uebersicht">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Übersicht der Verarbeitungen
          </h2>
          <p className="mt-2">
            Nachfolgend finden Sie eine Übersicht der Arten verarbeiteter Daten,
            der betroffenen Personen und der Zwecke der Verarbeitung.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-gray-50 p-4">
              <h3 className="font-medium text-[18px]  text-secondary-100">
                Arten der verarbeiteten Daten
              </h3>
              <ul className="mt-2 list-disc pl-5 text-sm space-y-1">
                <li>Bestandsdaten</li>
                <li>Kontaktdaten</li>
                <li>Inhaltsdaten</li>
                <li>Vertragsdaten</li>
                <li>Nutzungsdaten</li>
                <li>Meta-, Kommunikations- und Verfahrensdaten</li>
                <li>Standortdaten</li>
                <li>Protokolldaten</li>
              </ul>
            </div>
            <div className="rounded-xl bg-gray-50 p-4">
              <h3 className="font-medium text-[18px]  text-secondary-100">
                Kategorien betroffener Personen
              </h3>
              <ul className="mt-2 list-disc pl-5 text-sm space-y-1">
                <li>Nutzer (Webseitenbesucher)</li>
                <li>Kommunikationspartner</li>
                <li>Interessenten</li>
                <li>Leistungsempfänger und Auftraggeber</li>
              </ul>
            </div>
            <div className="rounded-xl bg-gray-50 p-4 md:col-span-2">
              <h3 className="font-medium text-[18px]  text-secondary-100">
                Zwecke der Verarbeitung
              </h3>
              <ul className="mt-2 list-disc pl-5 text-sm columns-1 md:columns-2 space-y-1">
                <li>
                  Bereitstellung des Onlineangebotes & Nutzerfreundlichkeit
                </li>
                <li>
                  Informationstechnische Infrastruktur & Sicherheitsmaßnahmen
                </li>
                <li>Kommunikation & Feedback</li>
                <li>Direktmarketing</li>
                <li>Reichweitenmessung, Tracking & Zielgruppenbildung</li>
                <li>Affiliate‑Nachverfolgung</li>
                <li>Organisations- und Verwaltungsverfahren</li>
                <li>Öffentlichkeitsarbeit</li>
                <li>Profile mit nutzerbezogenen Informationen</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Rechtsgrundlagen */}
        <section id="rechtsgrundlagen">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Maßgebliche Rechtsgrundlagen
          </h2>
          <p className="mt-2">
            Wir verarbeiten personenbezogene Daten auf Basis der DSGVO,
            insbesondere Art. 6 Abs. 1 S. 1 lit. a (Einwilligung), lit. b
            (Vertrag/Anbahnung) und lit. f (berechtigte Interessen). Zusätzlich
            gelten die nationalen Datenschutzvorgaben in Deutschland (insb.
            BDSG). Hinweise zum Schweizer DSG sind – soweit einschlägig – in
            diese Erklärung integriert.
          </p>
        </section>

        {/* Sicherheitsmaßnahmen */}
        <section id="sicherheitsmassnahmen">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">Sicherheitsmaßnahmen</h2>
          <p className="mt-2">
            Wir treffen geeignete technische und organisatorische Maßnahmen
            (TOM), um ein dem Risiko angemessenes Schutzniveau zu gewährleisten
            – u. a. Zugangskontrollen, Trennung von Daten, Verfahren zur
            Wahrnehmung von Betroffenenrechten und datenschutzfreundliche
            Voreinstellungen.
          </p>
        </section>

        {/* Übermittlung von personenbezogenen Daten */}
        <section id="datenuebermittlung">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Übermittlung von personenbezogenen Daten
          </h2>
          <p className="mt-2">
            Eine Übermittlung an andere Stellen, Dienstleister oder Anbieter
            erfolgt auf Grundlage gesetzlicher Vorgaben. Mit Empfängern werden
            geeignete Verträge zum Schutz Ihrer Daten geschlossen (z. B.
            Auftragsverarbeitung).
          </p>
        </section>

        {/* Internationale Datentransfers */}
        <section id="internationale-datentransfers">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Internationale Datentransfers
          </h2>
          <p className="mt-2">
            Übermittlungen in Drittländer erfolgen nur auf Basis eines
            Angemessenheitsbeschlusses (Art. 45 DSGVO), geeigneter Garantien
            (insb. Standardvertragsklauseln, Art. 46 DSGVO) oder ausdrücklicher
            Einwilligung. Hinweise zum EU‑US Data Privacy Framework (DPF) finden
            Sie bei den jeweils eingesetzten Anbietern.
          </p>
        </section>

        {/* Speicherung & Löschung */}
        <section id="datenspeicherung-und-loeschung">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Allgemeine Informationen zur Datenspeicherung und Löschung
          </h2>
          <p className="mt-2">
            Personenbezogene Daten werden gelöscht, sobald Einwilligungen
            widerrufen werden oder keine Rechtsgrundlagen mehr bestehen.
            Gesetzliche Aufbewahrungsfristen (u. a. nach HGB, AO, UStG) bleiben
            unberührt. Bei mehreren Fristen gilt die längste. Daten, die nur
            noch aus gesetzlichen Gründen aufbewahrt werden, verarbeiten wir
            ausschließlich zu diesen Zwecken.
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm space-y-1">
            <li>
              10 Jahre: z. B. Bücher, Aufzeichnungen, Buchungsbelege (§ 147 AO;
              § 257 HGB; § 14b UStG)
            </li>
            <li>6 Jahre: sonstige Geschäftsunterlagen (§ 147 AO; § 257 HGB)</li>
            <li>
              3 Jahre: Verjährungsfristen für zivilrechtliche Ansprüche
              (§§ 195, 199 BGB)
            </li>
          </ul>
        </section>

        {/* Rechte der betroffenen Personen */}
        <section id="betroffenenrechte">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Rechte der betroffenen Personen
          </h2>
          <ul className="mt-2 list-disc pl-5 text-sm space-y-1">
            <li>
              Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung
            </li>
            <li>Datenübertragbarkeit</li>
            <li>
              Widerspruch gegen Verarbeitungen auf Grundlage von Art. 6 Abs. 1
              lit. e/f DSGVO, einschließlich Profiling
            </li>
            <li>
              Widerruf erteilter Einwilligungen mit Wirkung für die Zukunft
            </li>
            <li>Beschwerde bei einer Aufsichtsbehörde</li>
          </ul>
        </section>

        {/* Bereitstellung & Webhosting */}
        <section id="webhosting">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Bereitstellung des Onlineangebotes und Webhosting
          </h2>
          <p className="mt-2">
            Zur Bereitstellung unserer Website verarbeiten wir u. a. IP‑Adresse
            und Protokolldaten (Server‑Logfiles). Diese werden zu
            Sicherheitszwecken und zur Sicherstellung der Stabilität verarbeitet
            und i. d. R. max. 30 Tage gespeichert.
          </p>
        </section>

        {/* Cookies */}
        <section id="einsatz-von-cookies">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">Einsatz von Cookies</h2>
          <p className="mt-2">
            Wir setzen Cookies und ähnliche Technologien ein. Soweit rechtlich
            erforderlich, holen wir Ihre Einwilligung vorab über ein
            Consent‑Banner ein. Sie können Einwilligungen jederzeit widerrufen
            und Cookies über die Einstellungen Ihres Browsers löschen.
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm space-y-1">
            <li>
              Session‑Cookies: werden beim Schließen des Browsers gelöscht
            </li>
            <li>
              Permanente Cookies: bleiben bis zu 24 Monate gespeichert (sofern
              nicht anders angegeben)
            </li>
          </ul>
        </section>

        {/* Blogs & Publikationsmedien */}
        <section id="blogs-und-publikationsmedien">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Blogs und Publikationsmedien
          </h2>
          <p className="mt-2">
            Sofern Kommentare oder Beiträge ermöglicht werden, können wir
            IP‑Adressen zur Missbrauchs‑/Spam‑Abwehr speichern. Inhalte und
            Metadaten werden bis zum Widerspruch der Nutzer gespeichert.
          </p>
        </section>

        {/* Kontakt- und Anfrageverwaltung */}
        <section id="kontakt-und-anfrageverwaltung">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Kontakt- und Anfrageverwaltung
          </h2>
          <p className="mt-2">
            Bei Kontaktaufnahme verarbeiten wir die mitgeteilten Daten (z. B.
            Name, E‑Mail, Inhalte der Anfrage) zur Bearbeitung Ihres Anliegens
            auf Grundlage von Art. 6 Abs. 1 lit. b bzw. lit. f DSGVO.
          </p>
        </section>

        {/* Newsletter */}
        <section id="newsletter">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Newsletter und elektronische Benachrichtigungen
          </h2>
          <p className="mt-2">
            Den Newsletter mit Reifen- und Felgenangeboten (wöchentlich und
            monatlich) senden wir nur mit Ihrer Einwilligung. Nach der Anmeldung
            bekommen Sie eine E‑Mail mit einem Bestätigungslink (Double-Opt-in).
            Anmeldungen ohne Bestätigung löschen wir nach 30 Tagen. Zum Nachweis
            speichern wir E‑Mail-Adresse, IP‑Adresse, Text der Einwilligung und
            die Zeitpunkte von Anmeldung und Bestätigung. Freiwillig können Sie
            Häufigkeit und Reifengröße angeben. Öffnungen und Klicks einzelner
            Empfänger werten wir nicht aus. Sie können sich jederzeit über den
            Link in jeder E‑Mail abmelden. Für den Versand nutzen wir einen
            E‑Mail-Dienstleister.
          </p>
        </section>

        {/* Webanalyse */}
        <section id="webanalyse">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Webanalyse, Monitoring und Optimierung
          </h2>
          <p className="mt-2">
            Zur Reichweitenmessung und Optimierung können Test‑ und
            Analyseverfahren eingesetzt werden. Es werden pseudonyme Profile
            gebildet; IP‑Adressen werden gekürzt (IP‑Masking), sofern technisch
            möglich.
          </p>
          <h3 className="mt-4 font-medium text-xl text-secondary-100">Google Analytics</h3>
          <p className="mt-2 text-sm">
            Dienstanbieter: Google Ireland Limited, Gordon House, Barrow Street,
            Dublin 4, Irland. Verarbeitung auf Basis Ihrer Einwilligung.
            IP‑Adressen werden bei EU‑Traffic nicht gespeichert; es werden grobe
            Standortdaten abgeleitet. Opt‑Out‑Optionen bietet Google u. a. über
            Browser‑Add‑on.
          </p>
          <h3 className="mt-4 font-medium text-xl text-secondary-100">Besucherquellen (ohne Cookies)</h3>
          <p className="mt-2 text-sm">
            Beim ersten Seitenaufruf einer Sitzung übermitteln wir an unseren Server, von welcher Website
            Sie kommen (nur der Domainname, z. B. google.de oder chatgpt.com), eventuelle UTM-Kampagnenparameter,
            die aufgerufene Seite und den Gerätetyp. Es werden keine Cookies gesetzt und keine IP-Adressen
            oder Kennungen gespeichert; die Zuordnung gilt nur für die aktuelle Browser-Sitzung
            (sessionStorage). Zweck ist die Auswertung, über welche Kanäle unsere Website gefunden wird
            (Art. 6 Abs. 1 lit. f DSGVO). Die Daten werden nach 13 Monaten gelöscht.
          </p>
          <h3 className="mt-4 font-medium text-xl text-secondary-100">Microsoft Clarity</h3>
          <p className="mt-2 text-sm">
            Dienstanbieter: Microsoft Ireland Operations Limited, One Microsoft Place, South
            County Business Park, Leopardstown, Dublin 18, Irland. Clarity erfasst, wie
            Besucher die Website nutzen (z. B. Mausbewegungen, Klicks, Scrollverhalten) und
            erstellt daraus Heatmaps und pseudonyme Sitzungsaufzeichnungen, damit wir die
            Bedienung verbessern können. Eingaben in Formularfelder werden maskiert. Clarity
            wird nur geladen, wenn Sie in den Cookie-Einstellungen der Kategorie „Analyse“
            zustimmen (Art. 6 Abs. 1 lit. a DSGVO); die Einwilligung können Sie jederzeit über
            das Cookie-Symbol widerrufen. Weitere Informationen:{' '}
            <a className="underline" href="https://privacy.microsoft.com/de-de/privacystatement" target="_blank" rel="noopener noreferrer">
              Datenschutzerklärung von Microsoft
            </a>.
          </p>
        </section>

        {/* Onlinemarketing */}
        <section id="onlinemarketing">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">Onlinemarketing</h2>
          <p className="mt-2">
            Für die Vermarktung von Inhalten können Cookies/Profiling eingesetzt
            werden. Es werden pseudonyme Profile verwendet; IP‑Adressen werden –
            soweit möglich – gekürzt. Opt‑Out‑Möglichkeiten finden Sie in den
            Datenschutzhinweisen der jeweiligen Anbieter oder über branchenweite
            Opt‑Out‑Seiten.
          </p>
        </section>

        {/* Affiliate */}
        <section id="affiliate-links">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Affiliate-Programme und Affiliate-Links
          </h2>
          <p className="mt-2">
            Bei Nutzung von Affiliate‑Links können Drittanbieter nachvollziehen,
            ob ein Angebot über unsere Seite wahrgenommen wurde
            (Provisionsabrechnung). Hierzu können Cookies und Kennungen
            eingesetzt werden.
          </p>
        </section>

        {/* Bewertungen */}
        <section id="kundenrezensionen">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Kundenrezensionen und Bewertungsverfahren
          </h2>
          <p className="mt-2">
            Zur Verifizierung echter Erfahrungen können wir mit Ihrer
            Einwilligung Daten (z. B. Name, E‑Mail, Bestell‑/Artikelnummer) an
            Bewertungsdienste übermitteln.
          </p>
        </section>

        {/* Social Media */}
        <section id="social-media">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Präsenzen in sozialen Netzwerken (Social Media)
          </h2>
          <p className="mt-2">
            Wir betreiben Profile auf Plattformen wie Facebook, Instagram,
            LinkedIn, Pinterest, X/Twitter oder Xing. Die Verarbeitung kann auch
            außerhalb der EU erfolgen. Betroffenenrechte sind am effektivsten
            direkt bei den Plattformen geltend zu machen.
          </p>
        </section>

        {/* Plug-ins */}
        <section id="plugins-und-inhalte">
          <h2 className="text-xl font-semibold mt-6 text-secondary-100">
            Plug-ins und eingebettete Funktionen sowie Inhalte
          </h2>
          <p className="mt-2">
            Drittanbieter (z. B. Google Fonts, Google Maps, YouTube) erhalten
            zur Auslieferung von Inhalten Ihre IP‑Adresse. Es können Cookies und
            Pixel‑Tags verwendet werden. Rechtsgrundlage ist i. d. R. Ihre
            Einwilligung oder unsere berechtigten Interessen.
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm space-y-1">
            <li>
              <strong>Google Fonts (Serverbezug):</strong> Einbindung zur
              einheitlichen Darstellung. Anbieter: Google Ireland Limited.
            </li>
            <li>
              <strong>Google Maps:</strong> Kartendienst von Google; Einbindung
              grundsätzlich nur mit Einwilligung.
            </li>
            <li>
              <strong>YouTube‑Videos:</strong> Videoplattform von Google;
              Einbindung grundsätzlich nur mit Einwilligung.
            </li>
          </ul>
        </section>

        <footer className="mt-12 border-t pt-6 text-sm text-gray-500">
          <p>
            Diese Datenschutzerklärung fasst die wesentlichen Punkte unserer
            Datenverarbeitung zusammen. Je nach eingesetzten Diensten können
            zusätzliche Hinweise an den jeweiligen Stellen erfolgen.
          </p>
        </footer>
      </LegalShell>
      <JsonLd id="ld-impressum" data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': 'https://www.reifexa.de/impressum-datenschutz#webpage',
          url: 'https://www.reifexa.de/impressum-datenschutz',
          name: 'Impressum & Datenschutz – Reifexa.de',
          description:
            'Datenschutzerklärung und Impressum von Reifexa.de.',
          inLanguage: 'de-DE',
          isPartOf: { '@id': 'https://www.reifexa.de/#website' },
          about: { '@id': 'https://www.reifexa.de/#org' },
        }} />
      <NewArticlesWrapper limit={8} />
    </>
  );
};

export default PrivacyPolicy;
