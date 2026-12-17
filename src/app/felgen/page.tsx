import type { Metadata } from 'next';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import JsonLd from '@/components/seo/JsonLd';
import WheelListing from '@/components/wheels/WheelListing';
import { SITE_URL } from '@/libs/seo/site';
import { fetchWheels, pickWheelQuery } from '@/libs/wheels';

export const revalidate = 300;

const TITLE = 'Felgen & Alufelgen günstig kaufen – Preisvergleich | Reifexa';
const DESCRIPTION =
  'Alufelgen, Stahlfelgen und Kompletträder im Preisvergleich: Suche nach Auto oder Größe, Filter für Zoll, Breite, Lochkreis und Einpresstiefe – mit Live-Vorschau am Auto.';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const q = pickWheelQuery(sp);
  const filtered = Object.keys(q).length > 0;
  const { total } = await fetchWheels({}, 1);
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: `${SITE_URL}/felgen` },
    // No thin page in Google before wheels are live; filtered views stay out of the index.
    robots: total === 0 || filtered ? { index: false, follow: true } : undefined,
    openGraph: { type: 'website', locale: 'de_DE', url: `${SITE_URL}/felgen`, siteName: 'Reifexa.de', title: TITLE, description: DESCRIPTION },
  };
}

export default async function FelgenPage({ searchParams }: Props) {
  const query = pickWheelQuery(await searchParams);
  const initial = await fetchWheels(query, 24);
  const crumbs = [
    { name: 'Startseite', url: `${SITE_URL}/` },
    { name: 'Felgen', url: `${SITE_URL}/felgen` },
  ];
  return (
    <div className="pb-16">
      <Breadcrumbs crumbs={crumbs} />
      <section className="custom-container pt-2">
        <WheelListing initial={initial} query={query} />

        <div className="mt-12 grid gap-4 text-[15px] leading-[165%] text-[#404042] md:grid-cols-3">
          {[
            ['Lochkreis (LK)', 'Anzahl und Abstand der Radschrauben, z. B. 5x112. Muss exakt zu Ihrem Auto passen – steht im CoC-Papier oder in der Felgenfreigabe.'],
            ['Einpresstiefe (ET)', 'Bestimmt, wie weit das Rad im Radkasten sitzt. Mit dem Felgenrechner prüfen Sie den Platz zu Kotflügel und Federbein.'],
            ['Mittenloch (ML)', 'Die Bohrung in der Felgenmitte. Ist sie größer als die Nabe Ihres Autos, gleichen Zentrierringe den Unterschied aus.'],
          ].map(([t, d]) => (
            <div key={t} className="rounded-[16px] border border-[#E9ECF3] bg-mono-0 p-5">
              <h2 className="mb-1.5 text-[17px] font-semibold text-[#16171A]">{t}</h2>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>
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
