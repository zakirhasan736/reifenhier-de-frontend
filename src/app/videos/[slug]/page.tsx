import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import LiteYouTube from '@/components/video/LiteYouTube';
import JsonLd from '@/components/seo/JsonLd';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import { SITE_URL, breadcrumbJsonLd } from '@/libs/seo/site';
import { titleDistinctFromH1 } from '@/libs/seo/title';
import { SITE_VIDEOS, durationLabel, videoJsonLd, videoPath, videoThumb } from '@/libs/seo/videos';

export function generateStaticParams() {
  return SITE_VIDEOS.map(v => ({ slug: v.slug }));
}

const find = (slug: string) => SITE_VIDEOS.find(v => v.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const v = find((await params).slug);
  if (!v) return { robots: { index: false } };
  const url = `${SITE_URL}${videoPath(v)}`;
  return {
    title: { absolute: titleDistinctFromH1(v.title) },
    description: v.description.slice(0, 158),
    alternates: { canonical: url },
    openGraph: {
      type: 'video.other',
      url,
      title: v.title,
      description: v.description,
      images: [{ url: videoThumb(v.id), width: 480, height: 360, alt: v.title }],
      videos: [{ url: `https://www.youtube.com/embed/${v.id}`, width: 1280, height: 720, type: 'text/html' }],
    },
    twitter: { card: 'player', title: v.title, description: v.description, images: [videoThumb(v.id)] },
  };
}

export default async function VideoPage({ params }: { params: Promise<{ slug: string }> }) {
  const v = find((await params).slug);
  if (!v) notFound();
  const url = `${SITE_URL}${videoPath(v)}`;
  const crumbs = [
    { name: 'Startseite', url: `${SITE_URL}/` },
    { name: 'Videos', url: `${SITE_URL}/videos` },
    { name: v.title, url },
  ];
  const more = SITE_VIDEOS.filter(o => o.id !== v.id).slice(0, 4);
  const date = new Date(v.uploadDate).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <div className="py-8 md:py-12">
      <div className="custom-container">
        <Breadcrumbs crumbs={crumbs} />
        <article className="mx-auto mt-4 max-w-[960px]">
          <LiteYouTube id={v.id} title={v.title} priority />
          <h1 className="mt-5 text-[24px] font-bold leading-tight text-[#16171A] md:text-[32px]">{v.title}</h1>
          <p className="mt-2 text-[13px] text-[#6B6E76]">
            Video · {durationLabel(v.duration)} Min. · veröffentlicht am {date} auf{' '}
            <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="underline">YouTube</a>
          </p>
          <p className="mt-4 text-[16px] leading-relaxed text-[#3A4050]">{v.description}</p>
          {v.related?.length ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {v.related.map(r => (
                <Link key={r.href} href={r.href} className="rounded-full bg-[#EEF2FF] px-4 py-2 text-[14px] font-semibold !text-[#2F4FD8] hover:bg-[#E0E7FF]">
                  {r.label} →
                </Link>
              ))}
            </div>
          ) : null}
        </article>
        <section className="mx-auto mt-12 max-w-[960px]" aria-labelledby="more-videos">
          <h2 id="more-videos" className="text-[20px] font-semibold text-[#16171A]">Weitere Videos</h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {more.map(o => (
              <li key={o.id}>
                <Link href={videoPath(o)} className="group block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={videoThumb(o.id)} alt={o.title} loading="lazy" className="aspect-video w-full rounded-[12px] object-cover" />
                  <span className="mt-2 block text-[14px] font-semibold text-[#16171A] group-hover:underline">{o.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/videos" className="mt-6 inline-block text-[14px] font-semibold !text-[#2F4FD8] underline">Alle Videos</Link>
        </section>
      </div>
      <JsonLd id="ld-video" data={videoJsonLd(v, url)} />
      <JsonLd id="ld-breadcrumb" data={breadcrumbJsonLd(crumbs)} />
    </div>
  );
}
