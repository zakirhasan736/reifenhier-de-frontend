import { SITE_URL } from '@/libs/seo/site';
import { latestArticles, xmlEsc } from '@/libs/blogs/feedItems';

export const revalidate = 1800;

/** RSS 2.0 feed of Reifexa articles — for Google News/Discover, Bing, feed readers and AI crawlers. */
export async function GET() {
  const items = await latestArticles(50);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>Reifexa.de – News &amp; Testberichte rund um Reifen</title>
  <link>${SITE_URL}/artikel</link>
  <atom:link href="${SITE_URL}/artikel/feed.xml" rel="self" type="application/rss+xml" />
  <description>Reifen-Ratgeber, Testberichte und Preis-News von Reifexa.de, dem Reifenpreisvergleich für Deutschland.</description>
  <language>de-de</language>
  <lastBuildDate>${new Date(items[0]?.updated || Date.now()).toUTCString()}</lastBuildDate>
${items
  .map(
    i => `  <item>
    <title>${xmlEsc(i.title)}</title>
    <link>${i.url}</link>
    <guid isPermaLink="true">${i.url}</guid>
    <pubDate>${new Date(i.published).toUTCString()}</pubDate>
    <description>${xmlEsc(i.summary)}</description>${i.image ? `\n    <media:content url="${xmlEsc(i.image)}" medium="image" />` : ''}
  </item>`
  )
  .join('\n')}
</channel>
</rss>`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=1800' } });
}
