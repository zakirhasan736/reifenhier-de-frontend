import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import JsonLd from '@/components/seo/JsonLd';
import WheelDetailView from '@/components/wheels/WheelDetailView';
import { SITE_URL } from '@/libs/seo/site';
import { fetchWheel, mm, wheelSizeLabel, wheelTitle } from '@/libs/wheels';

export const revalidate = 600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchWheel(slug);
  if (!data) return { title: 'Felge nicht gefunden | Reifexa', robots: { index: false } };
  const w = data.wheel;
  const name = `${wheelTitle(w)} ${wheelSizeLabel(w)}${w.et !== undefined ? ` ET${mm(w.et)}` : ''} ${w.pcdLabel || ''}`.trim();
  const title = `${name} ab ${w.minPrice.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € | Reifexa`;
  const description = `${name}${w.color ? ` in ${w.color}` : ''}: ${w.offerCount} ${w.offerCount === 1 ? 'Angebot' : 'Angebote'} im Preisvergleich, Satz ab ${(w.minPrice * 4).toLocaleString('de-DE', { maximumFractionDigits: 0 })} €. Mit Live-Vorschau am Auto.`;
  const url = `${SITE_URL}/felgen/${w.slug}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', locale: 'de_DE', url, siteName: 'Reifexa.de', title, description, images: w.image ? [{ url: w.image, alt: name }] : undefined },
  };
}

export default async function WheelPage({ params }: Props) {
  const { slug } = await params;
  const data = await fetchWheel(slug);
  if (!data) notFound();
  const w = data.wheel;
  const url = `${SITE_URL}/felgen/${w.slug}`;
  const crumbs = [
    { name: 'Startseite', url: `${SITE_URL}/` },
    { name: 'Felgen', url: `${SITE_URL}/felgen` },
    { name: `${wheelTitle(w)} ${wheelSizeLabel(w)}`, url },
  ];
  return (
    <div className="pb-16">
      <Breadcrumbs crumbs={crumbs} />
      <section className="custom-container pt-2">
        <WheelDetailView wheel={w} variants={data.variants} similar={data.similar} />
      </section>
      <JsonLd
        id="ld-wheel"
        data={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: `${wheelTitle(w)} ${wheelSizeLabel(w)}`,
          brand: { '@type': 'Brand', name: w.brand },
          image: w.image ? [w.image] : undefined,
          gtin13: w.ean && w.ean.length === 13 ? w.ean : undefined,
          color: w.color || undefined,
          category: 'Felgen',
          url,
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'EUR',
            lowPrice: w.minPrice,
            highPrice: w.maxPrice || w.minPrice,
            offerCount: w.offerCount,
            availability: w.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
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
