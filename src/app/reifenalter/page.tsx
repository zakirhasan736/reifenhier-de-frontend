import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import JsonLd from '@/components/seo/JsonLd';
import TyreAgeTool from '@/components/tools/TyreAgeTool';
import { SITE_URL } from '@/libs/seo/site';

const URL = `${SITE_URL}/reifenalter`;
const ADAC = 'https://www.adac.de/rund-ums-fahrzeug/reifen/reifenkauf/reifenalter/';
const title = 'Reifenalter prüfen: DOT-Nummer eingeben | Reifexa';
const description = 'Vier Ziffern der DOT-Nummer eingeben und sofort sehen, wie alt Ihre Reifen sind und wann Sie sie ersetzen sollten. Für Winter-, Sommer- und Ganzjahresreifen.';
export const metadata: Metadata = { title: { absolute: title }, description, alternates: { canonical: URL }, openGraph: { title, description, url: URL, locale: 'de_DE', type: 'article' } };

const faqs = [
  { q: 'Wo steht das Alter auf dem Reifen?', a: 'Auf der Seitenwand steht „DOT“ und dahinter eine Reihe aus Buchstaben und Zahlen. Die letzten vier Ziffern sind Woche und Jahr: 2324 bedeutet Woche 23 im Jahr 2024. Stehen dort keine vier Ziffern, schauen Sie auf die andere Seite des Reifens.' },
  { q: 'Gibt es ein Höchstalter für Autoreifen?', a: 'Für normale Pkw gibt es in Deutschland kein gesetzliches Höchstalter. Für Wohnwagen und Anhänger mit 100-km/h-Zulassung gilt eine Grenze von sechs Jahren.' },
  { q: 'Wie alt dürfen neue Reifen beim Kauf sein?', a: 'Der ADAC empfiehlt, dass Neureifen nicht älter als zwei Jahre sind. Der Reifenhandel (BRV) nennt Reifen bis drei Jahre „fabrikneu“, wenn sie richtig gelagert wurden.' },
  { q: 'Reicht es, auf das Profil zu achten?', a: 'Nein. Gummi wird mit den Jahren hart und haftet schlechter, auch wenn das Profil noch gut aussieht. Prüfen Sie beides.' },
];
const h2 = 'text-[22px] font-semibold leading-[125%] text-[#16171A] md:text-[26px]';

export default function TyreAgePage() {
  return (
    <div className="pb-14">
      <Breadcrumbs crumbs={[{ name: 'Startseite', url: SITE_URL }, { name: 'Reifenalter prüfen', url: URL }]} />
      <div className="mx-auto flex max-w-[860px] flex-col gap-8 px-4 pt-4">
        <header>
          <h1 className="text-[30px] font-semibold leading-[115%] text-[#16171A] md:text-[42px]">Wie alt sind meine Reifen?</h1>
          <p className="mt-3 !text-[16px] !leading-[160%] text-[#404042] md:!text-[17px]">Geben Sie die letzten vier Ziffern der DOT-Nummer ein. Sie steht auf der Seite jedes Reifens.</p>
        </header>
        <TyreAgeTool />
        <section>
          <h2 className={h2}>Wann sollten Reifen ersetzt werden?</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-[15px] text-[#16171A]">
              <thead><tr className="border-b border-[#E4E7EE] text-[14px] text-[#5A5B61]"><th className="py-2 pr-3 font-semibold">Reifenart</th><th className="py-2 pr-3 font-semibold">Prüfen lassen</th><th className="py-2 font-semibold">Ersetzen</th></tr></thead>
              <tbody>
                <tr className="border-b border-[#F0F2F6]"><th scope="row" className="py-2.5 pr-3 font-medium">Winterreifen, Ganzjahresreifen</th><td className="py-2.5 pr-3">ab etwa 6 Jahren</td><td className="py-2.5">spätestens nach 8 Jahren</td></tr>
                <tr className="border-b border-[#F0F2F6]"><th scope="row" className="py-2.5 pr-3 font-medium">Sommerreifen</th><td className="py-2.5 pr-3">ab etwa 8 Jahren</td><td className="py-2.5">spätestens nach 10 Jahren</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 !text-[15px] !leading-[160%] text-[#404042]">Die Werte folgen der Faustregel des <a href={ADAC} target="_blank" rel="noopener" className="!text-primary-100 underline">ADAC</a> für Sommer- und Winterreifen. Ganzjahresreifen bewerten wir wie Winterreifen, weil auch sie im Winter haften müssen. Bei Rissen, Beulen oder wenig Profil ersetzen Sie Reifen sofort, egal wie alt sie sind.</p>
        </section>
        <section>
          <h2 className={h2}>Häufige Fragen</h2>
          <div className="mt-3 space-y-4">{faqs.map(f => <div key={f.q}><h3 className="text-[17px] font-semibold text-[#16171A]">{f.q}</h3><p className="mt-0.5 !text-[15px] !leading-[160%] text-[#404042]">{f.a}</p></div>)}</div>
        </section>
        <nav aria-label="Weiter" className="flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-semibold">
          <Link href="/reifen-preisindex" className="!text-primary-100 underline">So entwickeln sich die Reifenpreise</Link>
          <Link href="/reifengroessen-rechner" className="!text-primary-100 underline">Reifengröße vergleichen</Link>
        </nav>
      </div>
      <JsonLd id="ld-faq" data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
    </div>
  );
}
