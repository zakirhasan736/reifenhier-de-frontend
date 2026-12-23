import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import JsonLd from '@/components/seo/JsonLd';
import WheelFitmentCalculator, { type SizePrice } from '@/components/seo/WheelFitmentCalculator';
import { SITE_URL } from '@/libs/seo/site';
import { MIN_LANDING_PRODUCTS, sizeSlug } from '@/libs/seo/landing';
import { fetchLandings } from '@/libs/seo/landingData';
import { uniqKeywords } from '@/libs/seo/keywords';

export const revalidate = 3600;

const PAGE_URL = `${SITE_URL}/felgenrechner`;
const TITLE = 'Felgenrechner: Einpresstiefe (ET), Felgenbreite & Plusgrößen berechnen | Reifexa';
const DESCRIPTION =
  'Felgen- und Reifenrechner: Serienrad mit neuer Rad-Reifen-Kombination vergleichen – Einpresstiefe, Spurplatten, Abstand zu Kotflügel und Federbein, Tacho und passende Plus- und Minusgrößen mit Preisen.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  keywords: uniqKeywords([
    'Felgenrechner',
    'ET Rechner',
    'Einpresstiefe Rechner',
    'Einpresstiefe berechnen',
    'Felgenbreite Reifen Tabelle',
    'Spurplatten Rechner',
    'Plusgrößen Reifen',
    'Umrüstgrößen Felgen',
    'Felgen Reifen Kombination',
    'Backspace berechnen',
    'Lenkrollradius Einpresstiefe',
    'Tachoabweichung Felgen',
    'Reifexa',
  ]),
  openGraph: {
    type: 'website',
    locale: 'de_DE',
    url: PAGE_URL,
    siteName: 'Reifexa.de',
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${SITE_URL}/images/banner-og-image.png`, width: 1230, height: 613, alt: 'Felgenrechner' }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [`${SITE_URL}/images/banner-og-image.png`] },
};

const FAQS = [
  {
    q: 'Was bedeutet die Einpresstiefe (ET)?',
    a: 'Die Einpresstiefe ist der Abstand in Millimetern zwischen der Mitte der Felge und der Fläche, mit der die Felge an der Radnabe anliegt. Je größer die ET, desto weiter sitzt das Rad im Radkasten; je kleiner, desto weiter steht es nach außen.',
  },
  {
    q: 'Wie wirkt sich eine Spurplatte aus?',
    a: 'Eine Spurplatte setzt das Rad um ihre Stärke nach außen. Rechnerisch sinkt die Einpresstiefe um genau diesen Wert: ET45 mit 15-mm-Spurplatte entspricht ET30. Spurplatten brauchen in Deutschland ein Gutachten und müssen in der Regel eingetragen werden.',
  },
  {
    q: 'Wie wird berechnet, ob das Rad an den Kotflügel stößt?',
    a: 'Der Rechner vergleicht die Außenkante von Reifen und Felge mit dem Serienrad: halbe Breite minus effektive Einpresstiefe. Die Differenz ziehen wir vom Platz zum Kotflügel ab, den Sie unter „Abstände am Fahrzeug“ eintragen können.',
  },
  {
    q: 'Welche Felgenbreite passt zu meinem Reifen?',
    a: 'Als Faustregel steigt die ideale Felgenbreite mit sinkendem Querschnitt. Für 205/55 R16 liegt sie bei 6,5 Zoll (passend etwa 5,5 bis 7,5 Zoll), für 225/45 R17 bei 7,5 Zoll. Verbindlich sind die Freigaben von Reifen-, Felgen- und Fahrzeughersteller.',
  },
  {
    q: 'Was ist eine Plusgröße?',
    a: 'Bei einer Plusgröße („Plus 1“, „Plus 2“) wird die Felge um 1 oder 2 Zoll größer und der Reifen flacher, damit der Raddurchmesser fast gleich bleibt – meist mit höchstens 1,5 bis 2 % Abweichung, damit der Tacho stimmt.',
  },
  {
    q: 'Muss ich andere Felgen eintragen lassen?',
    a: 'Steht die Rad-Reifen-Kombination nicht in der Zulassungsbescheinigung oder im CoC-Papier, brauchen Sie in der Regel eine ABE der Felge oder ein Teilegutachten mit Abnahme (TÜV, DEKRA, GTÜ). Der Rechner ersetzt keine Freigabe.',
  },
];

export default async function FelgenrechnerPage() {
  // "ab X €" for sizes we can actually show on a landing page.
  const prices: Record<string, SizePrice> = {};
  try {
    const { sizes } = await fetchLandings();
    for (const s of sizes) {
      if (s.count >= MIN_LANDING_PRODUCTS && s.minPrice > 0) prices[sizeSlug(s)] = { minPrice: s.minPrice, count: s.count };
    }
  } catch {
    /* calculator works without prices */
  }

  const crumbs = [
    { name: 'Startseite', url: `${SITE_URL}/` },
    { name: 'Reifengrößen', url: `${SITE_URL}/reifen` },
    { name: 'Felgenrechner', url: PAGE_URL },
  ];

  return (
    <div className="pb-16">
      <Breadcrumbs crumbs={crumbs} />
      <section className="custom-container pt-2">
        <h1 className="text-[26px] font-semibold text-[#16171A] md:text-[34px]">Felgenrechner: Einpresstiefe, Felgenbreite &amp; Plusgrößen</h1>
        <p className="mt-3 max-w-3xl text-[16px] leading-[160%] text-[#404042]">
          Tragen Sie Ihr Serienrad und die neue Rad-Reifen-Kombination ein. Der Rechner zeigt maßstäblich, wie weit das neue Rad zum
          Kotflügel und zum Federbein wandert, was Spurplatten bewirken, wie sich Tacho und Lenkrollradius ändern – und welche Plus- und
          Minusgrößen zu Ihrem Auto passen, mit aktuellen Reifenpreisen.
        </p>

        <div className="mt-6">
          <WheelFitmentCalculator prices={prices} />
        </div>

        <h2 className="mb-3 mt-12 text-[22px] font-semibold text-[#16171A] md:text-[26px]">So rechnet der Felgenrechner</h2>
        <div className="grid gap-4 text-[15px] leading-[165%] text-[#404042] md:grid-cols-2">
          <div className="rounded-[16px] border border-[#E9ECF3] bg-mono-0 p-5">
            <h3 className="mb-2 text-[17px] font-semibold text-[#16171A]">Raddurchmesser &amp; Tacho</h3>
            <p>
              Flankenhöhe = Breite × Querschnitt ÷ 100. Raddurchmesser = Felge in Zoll × 25,4 mm + 2 × Flankenhöhe. Aus dem Verhältnis der
              Durchmesser ergibt sich, wie schnell Sie bei einer Tachoanzeige wirklich fahren.
            </p>
          </div>
          <div className="rounded-[16px] border border-[#E9ECF3] bg-mono-0 p-5">
            <h3 className="mb-2 text-[17px] font-semibold text-[#16171A]">Einpresstiefe &amp; Spurplatten</h3>
            <p>
              Effektive ET = ET − Spurplatte. Die Innenkante des Reifens liegt bei ET + Breite ÷ 2 hinter der Nabe, die Außenkante bei Breite ÷
              2 − ET davor. Die Differenz zum Serienrad zeigt, wie viel Platz zu Federbein und Kotflügel bleibt.
            </p>
          </div>
          <div className="rounded-[16px] border border-[#E9ECF3] bg-mono-0 p-5">
            <h3 className="mb-2 text-[17px] font-semibold text-[#16171A]">Backspace</h3>
            <p>
              Der Abstand von der Nabe zur Innenkante der Felge: (Felgenbreite + 1 Zoll für die Felgenhörner) ÷ 2 + effektive ET. Hilfreich,
              wenn Sie den Platz zum Federbein direkt am Auto messen.
            </p>
          </div>
          <div className="rounded-[16px] border border-[#E9ECF3] bg-mono-0 p-5">
            <h3 className="mb-2 text-[17px] font-semibold text-[#16171A]">Lenkrollradius</h3>
            <p>
              Eine kleinere Einpresstiefe verschiebt die Radmitte nach außen – der Lenkrollradius wird positiver. Bis etwa 10 mm ist das kaum
              spürbar, darüber reagiert die Lenkung stärker auf Spurrillen und einseitiges Bremsen.
            </p>
          </div>
        </div>

        <h2 className="mb-3 mt-12 text-[22px] font-semibold text-[#16171A] md:text-[26px]">Häufige Fragen</h2>
        <div className="flex flex-col gap-2">
          {FAQS.map(f => (
            <details key={f.q} className="group rounded-[14px] border border-[#E9ECF3] bg-mono-0 px-5 py-4">
              <summary className="cursor-pointer list-none text-[16px] font-semibold text-[#16171A]">{f.q}</summary>
              <p className="mt-2 text-[15px] leading-[165%] text-[#404042]">{f.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-2">
          <Link href="/reifengroessen-rechner" className="rounded-full border border-[#E1E5EE] px-4 py-2 text-[14px] hover:border-primary-100 hover:text-primary-100">
            Reifengrößenrechner
          </Link>
          <Link href="/reifen" className="rounded-full border border-[#E1E5EE] px-4 py-2 text-[14px] hover:border-primary-100 hover:text-primary-100">
            Alle Reifengrößen
          </Link>
          <Link href="/winterreifen" className="rounded-full border border-[#E1E5EE] px-4 py-2 text-[14px] hover:border-primary-100 hover:text-primary-100">
            Winterreifen günstig
          </Link>
          <Link href="/sommerreifen" className="rounded-full border border-[#E1E5EE] px-4 py-2 text-[14px] hover:border-primary-100 hover:text-primary-100">
            Sommerreifen günstig
          </Link>
        </div>
      </section>

      <JsonLd
        id="ld-tool"
        data={{
          '@context': 'https://schema.org',
          // Not WebApplication: Google's app result requires ratings, and we have no real ones.
          '@type': 'WebPage',
          '@id': `${PAGE_URL}#webpage`,
          name: 'Felgenrechner',
          url: PAGE_URL,
          inLanguage: 'de-DE',
          description: DESCRIPTION,
          isAccessibleForFree: true,
          isPartOf: { '@id': `${SITE_URL}/#website` },
        }}
      />
      <JsonLd
        id="ld-faq"
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        }}
      />
      <JsonLd
        id="ld-breadcrumb"
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
        }}
      />
    </div>
  );
}
