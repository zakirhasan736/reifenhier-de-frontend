import { fetchMongoBlogs } from '@/libs/blogs/mongo';
import { SITE_URL } from '@/libs/seo/site';

const wpUrl = (process.env.NEXT_PUBLIC_WORDPRESS_URL || 'https://wp.reifexa.de').replace(/\/$/, '');

export type FeedItem = { title: string; url: string; published: string; updated: string; summary: string; image?: string };

const strip = (html = '') =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8217;|&rsquo;/g, '’')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Newest articles from both sources (WordPress + Reifexa CMS), newest first. */
export async function latestArticles(limit = 50): Promise<FeedItem[]> {
  const [wp, mongo] = await Promise.all([
    fetch(`${wpUrl}/wp-json/wp/v2/posts?per_page=${Math.min(limit, 100)}&_fields=slug,date_gmt,modified_gmt,title,excerpt,jetpack_featured_media_url`, {
      next: { revalidate: 1800 },
    })
      .then(r => (r.ok ? r.json() : []))
      .catch(() => []),
    fetchMongoBlogs({ page: 1, limit: Math.min(limit, 100) }).catch(() => ({ blogs: [] })),
  ]);
  const items: FeedItem[] = [];
  for (const p of Array.isArray(wp) ? wp : []) {
    if (!p?.slug) continue;
    items.push({
      title: strip(p.title?.rendered || p.slug),
      url: `${SITE_URL}/artikel/${encodeURIComponent(p.slug)}`,
      published: new Date(`${p.date_gmt || p.modified_gmt}Z`).toISOString(),
      updated: new Date(`${p.modified_gmt || p.date_gmt}Z`).toISOString(),
      summary: strip(p.excerpt?.rendered).slice(0, 400),
      image: p.jetpack_featured_media_url || undefined,
    });
  }
  for (const b of mongo.blogs || []) {
    items.push({
      title: b.title,
      url: `${SITE_URL}/artikel/${encodeURIComponent(b.slug)}`,
      published: new Date(b.createdAt).toISOString(),
      updated: new Date(b.updatedAt || b.createdAt).toISOString(),
      summary: (b.metaDescription || '').slice(0, 400),
      image: b.coverImage || undefined,
    });
  }
  const seen = new Set<string>();
  return items
    .filter(i => !Number.isNaN(Date.parse(i.published)) && !seen.has(i.url) && seen.add(i.url))
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, limit);
}

export const xmlEsc = (s = '') => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
