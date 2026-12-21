import type { Metadata } from 'next';
import Link from 'next/link';
import LiteYouTube from '@/components/video/LiteYouTube';
import JsonLd from '@/components/seo/JsonLd';
import { SITE_URL } from '@/libs/seo/site';
import { SITE_VIDEOS, durationLabel, videoPath, videoThumb } from '@/libs/seo/videos';

export const metadata: Metadata = {
  // absolute: the layout template would add a second brand ("| Reifexa | Reifexa.de")
  title: { absolute: 'Videos: Reifen vergleichen und günstig kaufen | Reifexa' },
  description:
    'Kurze Videos zum Reifenkauf: Preise bei allen Händlern vergleichen, Reifen nebeneinanderstellen, EU-Reifenlabel verstehen und den passenden Reifen in wenigen Klicks finden.',
  alternates: { canonical: `${SITE_URL}/videos` },
  openGraph: { url: `${SITE_URL}/videos`, type: 'website', images: [{ url: videoThumb(SITE_VIDEOS[0].id) }] },
};

export default function VideosPage() {
  const [first, ...rest] = SITE_VIDEOS;
  return (
    <div className="bg-[#F6F8FC] py-10 md:py-16">
      <div className="custom-container">
        <h1 className="text-[28px] font-bold leading-tight text-[#16171A] md:text-[40px]">Videos zum Reifenkauf</h1>
        <p className="mt-3 max-w-[720px] text-[15px] text-[#5B5D63] md:text-[17px]">
          In 1–2 Minuten erklärt: wie Sie auf Reifexa.de Reifenpreise bei allen Händlern vergleichen, Reifen nebeneinanderstellen und den
          günstigsten Shop finden.
        </p>
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <article className="min-w-0">
            <LiteYouTube id={first.id} title={first.title} priority />
            <h2 className="mt-4 text-[20px] font-semibold text-[#16171A]">
              <Link href={videoPath(first)} className="hover:underline">{first.title}</Link>
            </h2>
            <p className="mt-2 text-[14px] text-[#5B5D63]">{first.description}</p>
          </article>
          <ul className="flex min-w-0 flex-col gap-4">
            {rest.map(v => (
              <li key={v.id}>
                <Link href={videoPath(v)} className="group flex gap-3 rounded-[14px] bg-white p-2 ring-1 ring-[#E9ECF3] hover:ring-[#C9D6FC]">
                  <span className="relative aspect-video w-[140px] shrink-0 overflow-hidden rounded-[10px] bg-[#E9ECF3] text-[0px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={videoThumb(v.id)} alt={v.title} loading="lazy" className="aspect-video w-full object-cover" />
                    <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 text-[11px] font-semibold !text-white">{durationLabel(v.duration)}</span>
                  </span>
                  <span className="min-w-0 py-1 text-[14px] font-semibold leading-snug text-[#16171A] group-hover:underline">{v.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <JsonLd
        id="ld-videos"
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          '@id': `${SITE_URL}/videos#webpage`,
          url: `${SITE_URL}/videos`,
          name: 'Videos zum Reifenkauf',
          inLanguage: 'de-DE',
          isPartOf: { '@id': `${SITE_URL}/#website` },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: SITE_VIDEOS.map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}${videoPath(v)}`, name: v.title })),
          },
        }}
      />
    </div>
  );
}
