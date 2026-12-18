import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Calculator, Gauge } from 'lucide-react';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import JsonLd from '@/components/seo/JsonLd';
import SizeDirectory, { type DirectorySize } from '@/components/seo/SizeDirectory';
import TyreSizeAnatomy from '@/components/seo/TyreSizeAnatomy';
import { SITE_URL } from '@/libs/seo/site';
import { SIZES_INDEX_KEYWORDS } from '@/libs/seo/keywords';
import { sizeLabel, sizeSlug, sizeUrl } from '@/libs/seo/landing';
import { fetchLandings, fetchSizePopularity } from '@/libs/seo/landingData';

export const revalidate = 1800;

const TITLE = 'Reifengrößen: alle Größen von 13 bis 22 Zoll im Preisvergleich | Reifexa';
const DESCRIPTION =
  'Alle Reifengrößen auf einen Blick – nach Felgengröße sortiert, mit Suche, Preisen ab und Anzahl passender Automodelle. Dazu: So lesen Sie die Reifengröße (205/55 R16 91V).';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/reifen` },
  keywords: SIZES_INDEX_KEYWORDS,
  openGraph: {
    type: 'website',
    locale: 'de_DE',
    url: `${SITE_URL}/reifen`,
    siteName: 'Reifexa.de',
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${SITE_URL}/images/banner-og-image.png`, width: 1230, height: 613, alt: 'Reifengrößen' }],
  },
};

const FAQS = [
  {
    q: 'Wo finde ich meine Reifengröße?',
    a: 'Auf der Flanke Ihrer Reifen (z. B. 205/55 R16 91V), in der Zulassungsbescheinigung Teil I unter 15.1 und 15.2, im CoC-Papier oder oft auf einem Aufkleber in der Fahrertür bzw. im Tankdeckel.',
  },
  {
    q: 'Welche Reifengröße ist in Deutschland am häufigsten?',
    a: 'Bei Kompaktwagen sind 205/55 R16 und 195/65 R15 seit Jahren sehr verbreitet, bei neueren Modellen 205/55 R17, 225/45 R17 und SUV-Größen wie 215/60 R17. Die Liste oben zeigt, wie viele Automodelle in unserer Datenbank jede Größe fahren.',
  },
  {
    q: 'Darf ich eine andere Reifengröße fahren?',
    a: 'Nur wenn sie in den Fahrzeugpapieren steht oder durch eine Freigabe (ABE, Teilegutachten mit Abnahme) gedeckt ist. Mit dem Felgenrechner prüfen Sie vorab Durchmesser, Tacho und Platz im Radkasten.',
  },
  {
    q: 'Sind die Preise aktuell?',
    a: 'Die Preise kommen aus den Produktdaten unserer Partnershops und werden mehrmals täglich aktualisiert. „ab“ ist der günstigste Preis pro Reifen in dieser Größe über alle Saisons.',
  },
];

export default async function SizesIndex() {
  const [{ sizes }, popularity] = await Promise.all([fetchLandings(), fetchSizePopularity()]);
  const items: DirectorySize[] = sizes
    .filter(s => s.minPrice > 0)
    .map(s => ({ width: s.width, height: s.height, diameter: s.diameter, minPrice: s.minPrice, count: s.count, models: popularity[sizeSlug(s)] || 0 }));

  const rims = new Set(items.map(s => s.diameter)).size;
  const offers = items.reduce((n, s) => n + s.count, 0);
  const top = [...items].sort((a, b) => b.models - a.models || b.count - a.count).slice(0, 20);

  const crumbs = [
    { name: 'Startseite', url: `${SITE_URL}/` },
    { name: 'Reifengrößen', url: `${SITE_URL}/reifen` },
  ];

  return (
    <div className="pb-16">
      <Breadcrumbs crumbs={crumbs} />
      <section className="custom-container pt-2">
        <h1 className="text-[26px] font-semibold text-[#16171A] md:text-[34px]">Reifengrößen: alle Größen im Preisvergleich</h1>
        <p className="mt-3 max-w-3xl text-[16px] leading-[160%] text-[#404042]">
          Finden Sie Ihre Größe nach Felgendurchmesser sortiert oder über die Suche. Zu jeder Größe sehen Sie den günstigsten Preis, die Zahl der
          Reifen im Vergleich und – wo bekannt – wie viele Automodelle sie ab Werk fahren.
        </p>

        <dl className="mt-5 grid max-w-3xl grid-cols-3 gap-2">
          {[
            ['Reifengrößen', items.length],
            ['Felgengrößen', rims],
            ['Reifen im Vergleich', offers],
          ].map(([k, v]) => (
            <div key={k} className="rounded-[14px] border border-[#E9ECF3] bg-mono-0 px-3 py-3">
              <dt className="text-[12px] text-[#6B6E76]">{k}</dt>
              <dd className="text-[20px] font-semibold tabular-nums text-[#16171A] md:text-[24px]">{Number(v).toLocaleString('de-DE')}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6">
          <SizeDirectory sizes={items} />
        </div>

        <div className="mt-8 grid gap-3 md:grid-cols-2 [&>*]:min-w-0">
          <Link href="/felgenrechner" className="group flex items-center gap-3 rounded-[18px] sm:gap-4 border border-[#E9ECF3] bg-mono-0 p-4 hover:border-primary-100">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#EEF3FF] text-primary-100">
              <Calculator size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-semibold text-[#16171A] [overflow-wrap:anywhere]">Felgenrechner</span>
              <span className="block text-[13.5px] text-[#404042]">Einpresstiefe, Felgenbreite und Plusgrößen – passt das neue Rad?</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-[#6B6E76] group-hover:text-primary-100" />
          </Link>
          <Link href="/reifengroessen-rechner" className="group flex items-center gap-3 rounded-[18px] sm:gap-4 border border-[#E9ECF3] bg-mono-0 p-4 hover:border-primary-100">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#EEF3FF] text-primary-100">
              <Gauge size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-semibold text-[#16171A] [overflow-wrap:anywhere]">Reifengrößenrechner</span>
              <span className="block text-[13.5px] text-[#404042]">Zwei Größen vergleichen: Durchmesser, Abrollumfang, Tacho.</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-[#6B6E76] group-hover:text-primary-100" />
          </Link>
        </div>

        <div className="mt-8">
          <TyreSizeAnatomy />
        </div>

        <h2 className="mb-3 mt-10 text-[22px] font-semibold text-[#16171A] md:text-[26px]">Häufige Fragen</h2>
        <div className="flex flex-col gap-2">
          {FAQS.map(f => (
            <details key={f.q} className="rounded-[14px] border border-[#E9ECF3] bg-mono-0 px-5 py-4">
              <summary className="cursor-pointer list-none text-[16px] font-semibold text-[#16171A]">{f.q}</summary>
              <p className="mt-2 text-[15px] leading-[165%] text-[#404042]">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <JsonLd
        id="ld-collection"
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Reifengrößen',
          url: `${SITE_URL}/reifen`,
          inLanguage: 'de-DE',
          description: DESCRIPTION,
          isPartOf: { '@id': `${SITE_URL}/#website` },
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: items.length,
            itemListElement: top.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: `${sizeLabel(s)} Reifen`, url: sizeUrl(s) })),
          },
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
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
        }}
      />
    </div>
  );
}
