import type { MetadataRoute } from 'next'
import { SITE_VIDEOS, videoPath } from '@/libs/seo/videos'
import { SITE_URL } from '@/libs/seo/site'
import { brandPath, MIN_COMBO_PRODUCTS, MIN_LANDING_PRODUCTS, SEASONS, sizeBrandPath, sizePath } from '@/libs/seo/landing'
import { fetchLandings } from '@/libs/seo/landingData'
import { fetchWheelSlugs } from '@/libs/wheels'
import { fetchPriceIndex } from '@/libs/priceIndex'

export const revalidate = 3600

/** Root sitemap: static pages + size/brand/season landing pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: Array<{
    path: string
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
    priority: number
  }> = [
    { path: '/', changeFrequency: 'daily', priority: 1 },
    { path: '/produkte', changeFrequency: 'daily', priority: 0.9 },
    { path: '/reifenpreisvergleich', changeFrequency: 'weekly', priority: 0.85 },
    ...SEASONS.map(s => ({ path: `/${s.slug}`, changeFrequency: 'daily' as const, priority: 0.9 })),
    { path: '/reifen', changeFrequency: 'daily', priority: 0.8 },
    { path: '/reifengroessen-rechner', changeFrequency: 'monthly', priority: 0.75 },
    { path: '/felgenrechner', changeFrequency: 'monthly', priority: 0.75 },
    { path: '/reifenalter', changeFrequency: 'monthly', priority: 0.75 },
    // only when there are numbers (without them the page is noindex)
    ...((await fetchPriceIndex()) ? [{ path: '/reifen-preisindex', changeFrequency: 'weekly' as const, priority: 0.8 }] : []),
    { path: '/marken', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/artikel', changeFrequency: 'daily', priority: 0.8 },
    { path: '/videos', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/ki-assistent', changeFrequency: 'monthly', priority: 0.5 },
    ...SITE_VIDEOS.map(v => ({ path: videoPath(v), changeFrequency: 'monthly' as const, priority: 0.5 })),
    { path: '/impressum-datenschutz', changeFrequency: 'monthly', priority: 0.3 },
    { path: '/AGB', changeFrequency: 'monthly', priority: 0.3 },
    { path: '/auto-api', changeFrequency: 'weekly', priority: 0.6 },
    { path: '/auto-api/dokumentation', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/auto-api/bedingungen', changeFrequency: 'monthly', priority: 0.3 },
    { path: '/auto-api/preise-und-zahlung', changeFrequency: 'monthly', priority: 0.3 },
  ]

  const { sizes, brands, brandSizes } = await fetchLandings()
  const landing: MetadataRoute.Sitemap = [
    ...sizes
      .filter(s => s.count >= MIN_LANDING_PRODUCTS)
      .map(s => ({
        url: `${SITE_URL}${sizePath(s)}`,
        ...(s.updatedAt ? { lastModified: new Date(s.updatedAt) } : {}),
        changeFrequency: 'daily' as const,
        priority: 0.8,
      })),
    ...brands
      .filter(b => b.count >= MIN_LANDING_PRODUCTS)
      .map(b => ({
        url: `${SITE_URL}${brandPath(b.name)}`,
        ...(b.updatedAt ? { lastModified: new Date(b.updatedAt) } : {}),
        changeFrequency: 'daily' as const,
        priority: 0.7,
      })),
    // size × brand ("Michelin 195/65 R15") – the long-tail queries that already bring impressions
    ...brandSizes
      // Only combos with a real choice of tyres go in the sitemap: in Search
      // Console most of the 2,000 combos sat in "Discovered – not indexed".
      // Smaller combos stay live and linked from their size and brand pages.
      .filter(b => b.count >= Math.max(MIN_COMBO_PRODUCTS, Number(process.env.SITEMAP_MIN_COMBO_PRODUCTS) || 6))
      .sort((a, b) => b.count - a.count)
      .slice(0, Number(process.env.SITEMAP_MAX_COMBOS) || 1000)
      .map(b => ({
        url: `${SITE_URL}${sizeBrandPath(b, b.brand)}`,
        changeFrequency: 'daily' as const,
        priority: 0.6,
      })),
  ]

  // Wheels: listing + every wheel page, only once wheels are live.
  const wheelSlugs = await fetchWheelSlugs()
  const wheels: MetadataRoute.Sitemap = wheelSlugs.length
    ? [
        { url: `${SITE_URL}/felgen`, changeFrequency: 'daily' as const, priority: 0.85 },
        ...wheelSlugs.slice(0, 20000).map(w => ({
          url: `${SITE_URL}/felgen/${w.slug}`,
          ...(w.updatedAt ? { lastModified: new Date(w.updatedAt) } : {}),
          changeFrequency: 'daily' as const,
          priority: 0.6,
        })),
      ]
    : []

  return [
    ...pages.map(({ path, changeFrequency, priority }) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency,
      priority,
    })),
    ...landing,
    ...wheels,
  ]
}
