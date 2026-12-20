import { latestArticles, xmlEsc } from '@/libs/blogs/feedItems';

export const revalidate = 1800;

/**
 * Google News sitemap: only articles from the last 2 days (Google's rule).
 * Empty <urlset> when nothing new — that's valid. Getting into Google News
 * itself is Google's decision (Publisher Center); this makes new articles
 * eligible and found quickly.
 */
export async function GET() {
  const since = Date.now() - 2 * 24 * 3600 * 1000;
  const items = (await latestArticles(100)).filter(i => Date.parse(i.published) >= since);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items
  .map(
    i => `  <url>
    <loc>${i.url}</loc>
    <news:news>
      <news:publication><news:name>Reifexa.de</news:name><news:language>de</news:language></news:publication>
      <news:publication_date>${i.published}</news:publication_date>
      <news:title>${xmlEsc(i.title)}</news:title>
    </news:news>
  </url>`
  )
  .join('\n')}
</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=1800' } });
}
