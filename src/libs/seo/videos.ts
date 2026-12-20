/**
 * Reifexa's own YouTube videos (channel @ReifexaDE). Each gets a watch page on
 * reifexa.de (/videos/<slug>) with the video as the main content, VideoObject
 * markup and an entry in /video-sitemap.xml — what Google needs to show
 * reifexa.de in the "Videos" tab and in video results. Dates and durations
 * are YouTube's own values. New video → add one entry here.
 */
export type SiteVideo = {
  id: string; // YouTube video id
  slug: string;
  title: string;
  description: string;
  uploadDate: string; // ISO 8601 incl. offset
  duration: string; // ISO 8601 duration
  /** pages this video explains (internal links on the watch page) */
  related?: { href: string; label: string }[];
};

export const SITE_VIDEOS: SiteVideo[] = [
  {
    id: '--PUpiUBNdQ',
    slug: 'reifen-guenstig-kaufen-besten-preis-finden',
    title: 'Reifen günstig kaufen: So findest du den besten Preis auf reifexa.de',
    description:
      'In unter 2 Minuten alle Funktionen der Produktseite auf reifexa.de: Händlerpreise inklusive Versand, Lieferzeiten, Zahlungsarten, EU-Reifenlabel, Preisverlauf und Preisalarm – und wie du damit beim Reifenkauf Geld sparst.',
    uploadDate: '2026-10-28T14:07:03-07:00',
    duration: 'PT1M53S',
    related: [{ href: '/produkte', label: 'Alle Reifenangebote' }, { href: '/reifenpreisvergleich', label: 'Reifenpreisvergleich' }],
  },
  {
    id: 'fcPtsldxf6E',
    slug: 'toyo-snowprox-s954-suv-265-50-r20-preisvergleich',
    title: 'Toyo Snowprox S954 SUV 265/50 R20 im Preisvergleich – 5 Shops, bis 58 € sparen',
    description:
      'Winterreifen fürs SUV: der Toyo Snowprox S954 SUV in 265/50 R20 107V bei 5 Shops verglichen. Der günstigste Shop ist 14,66 € pro Reifen billiger als der teuerste – bis 58 € für einen Satz.',
    uploadDate: '2026-10-28T14:03:12-07:00',
    duration: 'PT1M41S',
    related: [{ href: '/reifen/265-50-r20', label: 'Reifen 265/50 R20' }, { href: '/winterreifen', label: 'Winterreifen' }],
  },
  {
    id: 'DpB6woca0Vo',
    slug: 'reifen-direkt-vergleichen-preis-eu-label-rollgeraeusch',
    title: 'Reifen direkt vergleichen: Preis, EU-Label & Rollgeräusch nebeneinander',
    description:
      'Mit dem Reifenvergleich auf Reifexa.de stellst du bis zu 4 Reifen nebeneinander – Preis, EU-Reifenlabel (Rollwiderstand, Nasshaftung) und Rollgeräusch auf einen Blick, am Computer und am Smartphone.',
    uploadDate: '2026-10-28T02:26:36-07:00',
    duration: 'PT1M10S',
    related: [{ href: '/produkte', label: 'Reifen auswählen und vergleichen' }],
  },
  {
    id: '0R_XTIZV1HQ',
    slug: 'reifenpreise-vergleichen-haendler-versandkosten-preisverlauf',
    title: 'Reifenpreise vergleichen: alle Händler, Versandkosten & Preisverlauf auf einen Blick',
    description:
      'Händlerpreise direkt auf jeder Produktkarte (Ab-Preis, Preistrend, günstigste Shops), „Alle Angebote anzeigen“ mit allen Händlern auf einer Seite, Versandkosten und Preisverlauf der letzten Tage.',
    uploadDate: '2026-10-28T02:22:59-07:00',
    duration: 'PT1M18S',
    related: [{ href: '/reifenpreisvergleich', label: 'Reifenpreisvergleich' }],
  },
  {
    id: 'i_yKeXzajyU',
    slug: 'reifen-finden-in-wenigen-klicks',
    title: 'Reifen finden in wenigen Klicks – so funktioniert Reifexa.de (Desktop & Handy)',
    description:
      'So findest du auf Reifexa.de in wenigen Klicks den passenden Reifen: Suche nach Reifengröße, Auto oder Marke, Filter nach Saison und EU-Label – auf dem Desktop und am Handy.',
    uploadDate: '2026-10-28T02:18:09-07:00',
    duration: 'PT1M3S',
    related: [{ href: '/reifen', label: 'Reifen nach Größe' }, { href: '/marken', label: 'Reifen nach Marke' }],
  },
  {
    id: 'XCcUJVm-2xY',
    slug: 'warum-mehr-bezahlen-reifenpreise',
    title: 'Warum mehr bezahlen? Derselbe Reifen ist woanders oft günstiger',
    description:
      'Viele Autofahrer vergleichen beim Reifenkauf nicht alle Händler. Derselbe Reifen kostet je nach Shop deutlich unterschiedlich – Reifexa.de zeigt alle Preise auf einen Blick.',
    uploadDate: '2026-10-27T22:04:16-07:00',
    duration: 'PT0M31S',
    related: [{ href: '/', label: 'Zur Startseite' }],
  },
];

export const videoThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const videoPath = (v: Pick<SiteVideo, 'slug'>) => `/videos/${v.slug}`;
export const secondsOf = (iso: string) => {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) : 0;
};
export const durationLabel = (iso: string) => {
  const s = secondsOf(iso);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function videoJsonLd(v: SiteVideo, pageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': `${pageUrl}#video`,
    name: v.title,
    description: v.description,
    thumbnailUrl: [videoThumb(v.id), `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`],
    uploadDate: v.uploadDate,
    duration: v.duration,
    embedUrl: `https://www.youtube-nocookie.com/embed/${v.id}`,
    contentUrl: `https://www.youtube.com/watch?v=${v.id}`,
    inLanguage: 'de-DE',
    publisher: { '@id': 'https://www.reifexa.de/#org' },
  };
}
