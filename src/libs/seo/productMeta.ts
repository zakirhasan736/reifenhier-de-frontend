import type { Metadata } from 'next';
import { safeSeoImageUrl, SITE_URL, productCanonicalUrl } from '@/libs/seo/site';
import { toMoneyNumber } from '@/libs/money';
import { sizeSpellings, uniqKeywords } from '@/libs/seo/keywords';
import { cutWords, TITLE_HARD_MAX, TITLE_MAX } from '@/libs/seo/title';
import {
  brandPath,
  brandUrl,
  euro,
  seasonForCategory,
  sizeFromText,
  isValidSize,
  sizeLabel,
  sizePath,
  sizeUrl,
} from '@/libs/seo/landing';

export interface SeoOffer {
  vendor?: string;
  price?: number | string;
  in_stock?: boolean | string;
  delivery_cost?: string | number;
  delivery_time?: string;
}

export interface SeoProduct {
  slug: string;
  brand_name?: string;
  product_name?: string;
  product_image?: string | string[];
  merchant_product_third_category?: string;
  category_name?: string;
  search_price?: number | string;
  cheapest_offer?: number | string;
  expensive_offer?: number | string;
  average_rating?: number;
  review_count?: number;
  rating_count?: number;
  in_stock?: string | boolean;
  ean?: string;
  dimensions?: string;
  fuel_class?: string;
  wet_grip?: string;
  noise_class?: string;
  width?: string;
  height?: string;
  diameter?: string;
  lastIndex?: string;
  speedIndex?: string;
  description?: string;
  descriptions?: string;
  tyre_label_info?: { noise_level_db?: string | number | null } | null;
  offers?: SeoOffer[];
}

// ---------------------------------------------------------------- helpers

export function productSize(p: SeoProduct) {
  if (p.width && p.height && p.diameter && isValidSize(p.width, p.height, p.diameter)) {
    return {
      width: String(p.width),
      height: String(p.height),
      diameter: String(p.diameter),
    };
  }
  return sizeFromText(p.dimensions) || sizeFromText(p.product_name);
}

/** "205/55 R16" */
export function extractSize(p: SeoProduct): string | undefined {
  const s = productSize(p);
  return s ? sizeLabel(s) : undefined;
}

export function normalizeSeason(p: SeoProduct): string | undefined {
  return seasonForCategory(p.merchant_product_third_category)?.label;
}

function pricedOffers(p: SeoProduct) {
  return (p.offers || [])
    .map(o => ({ ...o, price: toMoneyNumber(o.price) ?? 0 }))
    .filter(o => o.price > 0);
}

/** Positive price or null — a 0 / negative price means "no price". */
function positivePrice(v: unknown): number | null {
  const n = toMoneyNumber(v);
  return n != null && n > 0 ? n : null;
}

/**
 * Offers a shopper can actually buy: in-stock ones when there are any,
 * otherwise all priced offers. Title, description, OpenGraph and the
 * Product schema all use this, so they always show the same "ab" price —
 * an out-of-stock shop must never set the lowest price.
 */
function sellableOffers(p: SeoProduct) {
  const offers = pricedOffers(p);
  const inStock = offers.filter(o => isInStock(o.in_stock));
  return inStock.length ? inStock : offers;
}

function priceRange(p: SeoProduct) {
  const offers = sellableOffers(p);
  const prices = offers.map(o => o.price as number);
  const low =
    (prices.length ? Math.min(...prices) : null) ??
    positivePrice(p.cheapest_offer) ??
    positivePrice(p.search_price) ??
    null;
  const highRaw =
    (prices.length ? Math.max(...prices) : null) ??
    positivePrice(p.expensive_offer) ??
    low;
  const high = low != null && highRaw != null && highRaw < low ? low : highRaw;
  return { low, high, count: offers.length };
}

/** Public: the price range every visible "ab …" label should use. */
export function productPriceRange(p: SeoProduct) {
  return priceRange(p);
}

export function isInStock(v: unknown) {
  if (v === false) return false;
  const s = String(v ?? '').toLowerCase();
  return !(
    s === 'false' ||
    s === '0' ||
    s === 'outofstock' ||
    s === 'out of stock'
  );
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Name without brand and without the size (the title adds both itself). */
export function modelName(p: SeoProduct) {
  let name = String(p.product_name || '').trim();
  const brand = String(p.brand_name || '').trim();
  if (brand) name = name.replace(new RegExp(`^${escapeRegExp(brand)}\\s*`, 'i'), '');
  return name
    // every size occurrence ("225/45 ZR18 … 225/45 R18", "215/65 R16C")
    .replace(/\b(?:HL|LT|P)?\d{3}\s*\/\s*\d{2}\s*Z?R?F?\s*\d{2}C?\b/gi, '')
    // load/speed index anywhere ("95(Y)", "106H/104H", "91H") — the title adds it once
    .replace(/(^|\s)\d{2,3}\(?[A-Z]{1,2}\)?(\/\d{2,3}\(?[A-Z]{1,2}\)?)?(?=\s|$)/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function loadSpeed(p: SeoProduct) {
  if (p.lastIndex && p.speedIndex) return `${p.lastIndex}${p.speedIndex}`;
  const m = String(p.product_name || '').match(
    /(?:^|[\s\d/])Z?R\s?\d{2}C?\s+(\d{2,3}\(?[A-Z]{1,2}\)?)/i
  );
  return m ? m[1].toUpperCase().replace(/[()]/g, '') : '';
}

/** Nothing worth indexing (no name or no price). */
export function isThinProduct(p: SeoProduct): boolean {
  return !(p.brand_name && p.product_name) || priceRange(p).low == null;
}

// ---------------------------------------------------------------- title & description

/**
 * "Continental PremiumContact 6 205/55 R16 91V ab 89,90 € | Reifexa"
 * Brand + model + size first (what people search), price for click-through.
 */
export function buildProductTitle(p: SeoProduct): string {
  const size = extractSize(p);
  const { low } = priceRange(p);
  const price = low ? ` ab ${euro(low)} €` : ' Preisvergleich';
  const build = (model: string) =>
    [p.brand_name, model, size, loadSpeed(p)].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  let words = modelName(p).split(' ').filter(Boolean);
  let base = build(words.join(' '));
  if (low && `${base}${price} – Preisvergleich | Reifexa`.length <= TITLE_MAX) return `${base}${price} – Preisvergleich | Reifexa`;
  if (`${base}${price} | Reifexa`.length <= TITLE_MAX) return `${base}${price} | Reifexa`;
  if (`${base}${price}`.length <= TITLE_HARD_MAX) return `${base}${price}`;
  // Long feed names ("Ventus S1 evo3 K127 XL FSL"): drop trailing model tokens until it fits.
  while (words.length > 1 && `${base}${price}`.length > TITLE_HARD_MAX) {
    words = words.slice(0, -1);
    base = build(words.join(' '));
  }
  const t = `${base}${price}`;
  return t.length <= TITLE_HARD_MAX ? t : cutWords(base, TITLE_MAX);
}

/** ≤ ~160 chars, German, numbers + call to action. */
export function buildProductDescription(p: SeoProduct): string {
  const size = extractSize(p);
  const season = normalizeSeason(p);
  const { low, high, count } = priceRange(p);
  const name = [p.brand_name, modelName(p), size].filter(Boolean).join(' ');

  let priceText = 'im Reifen-Preisvergleich.';
  if (count > 1 && low && high && high > low) {
    priceText = `${count} Shops im Vergleich: ${euro(low)} € bis ${euro(high)} €.`;
  } else if (low) {
    priceText = `ab ${euro(low)} € im Reifen-Preisvergleich.`;
  }

  const noise = p.tyre_label_info?.noise_level_db
    ? `${p.tyre_label_info.noise_level_db} dB`
    : p.noise_class
      ? `Geräusch ${p.noise_class}`
      : '';
  const label = [
    p.fuel_class && `Rollwiderstand ${p.fuel_class}`,
    p.wet_grip && `Nasshaftung ${p.wet_grip}`,
    noise,
  ].filter(Boolean);

  const parts = [
    `${name}${season ? ` (${season})` : ''}: ${priceText}`,
    label.length ? `EU-Label: ${label.join(', ')}.` : '',
    count > 1 ? 'Preisverlauf & Preisalarm.' : 'Jetzt günstigsten Händler finden.',
  ].filter(Boolean);

  let text = parts.join(' ');
  if (text.length > 160) text = `${parts[0]} Jetzt vergleichen.`;
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * 10–20 product long-tails, built from the product's own data so every page
 * gets a unique set: model + size + index, size spellings people type
 * ("205/55R16"), season + size, "Test", "Preisvergleich", EU-label terms,
 * EAN — plus a few defaults. Google ignores meta keywords; the same phrases
 * are shown as visible links/copy (productRelatedSearches, productSeoText).
 */
export function buildProductKeywords(p: SeoProduct): string[] {
  const sz = productSize(p);
  const size = sz ? sizeLabel(sz) : '';
  const season = normalizeSeason(p) || '';
  const brand = (p.brand_name || '').trim();
  const model = modelName(p);
  const bm = [brand, model].filter(Boolean).join(' ');
  const li = loadSpeed(p);
  const spellings = sz ? sizeSpellings(sz) : [];
  return uniqKeywords(
    [
      bm,
      size && `${bm} ${size}`,
      size && li && `${bm} ${size} ${li}`,
      model && `${bm} Test`,
      model && `${bm} Preisvergleich`,
      model && `${bm} günstig kaufen`,
      season && size && `${season} ${size}`,
      season && size && `${season} ${size} günstig`,
      size && `${size} Preisvergleich`,
      size && li && `${size} ${li}`,
      ...spellings.slice(1),
      brand && season && size && `${brand} ${season} ${size}`,
      brand && season && `${brand} ${season}`,
      brand && `${brand} Reifen`,
      sz && `${sz.diameter} Zoll ${season || 'Reifen'}`,
      p.wet_grip && season && `${season} Nasshaftung ${p.wet_grip}`,
      p.ean && `EAN ${p.ean}`,
      'Reifenpreisvergleich',
      'Reifen vergleichen',
      'Reifen Preisverlauf',
      'Reifexa',
    ],
    24
  );
}

export type SearchLink = { label: string; href: string };

/**
 * Visible "Ähnliche Suchanfragen" links — keyword anchors that point only to
 * indexable landing pages (filter URLs are blocked in robots.txt).
 */
export function productRelatedSearches(p: SeoProduct): SearchLink[] {
  const sz = productSize(p);
  const season = seasonForCategory(p.merchant_product_third_category);
  const brand = (p.brand_name || '').trim();
  const links: SearchLink[] = [];
  if (sz && season) links.push({ label: `${season.label} ${sizeLabel(sz)}`, href: sizePath(sz) });
  else if (sz) links.push({ label: `${sizeLabel(sz)} Reifen`, href: sizePath(sz) });
  if (brand) links.push({ label: `${brand} Reifen günstig`, href: brandPath(brand) });
  if (season) links.push({ label: `${season.label} günstig kaufen`, href: `/${season.slug}` });
  links.push({ label: 'Reifengrößen vergleichen', href: '/reifengroessen-rechner' });
  links.push({ label: 'Reifenpreisvergleich: so funktioniert’s', href: '/reifenpreisvergleich' });
  if (sz) links.push({ label: 'Alle Reifengrößen', href: '/reifen' });
  links.push({ label: 'Reifenmarken vergleichen', href: '/marken' });
  return links;
}

/** One natural German sentence pair with the product's long-tails (visible copy). */
export function productSeoText(p: SeoProduct): string {
  const size = extractSize(p);
  const season = normalizeSeason(p);
  const li = loadSpeed(p);
  const bm = [p.brand_name, modelName(p)].filter(Boolean).join(' ');
  const { low, count } = priceRange(p);
  const what = [bm, size, li].filter(Boolean).join(' ');
  const first = `Sie suchen den ${what}${season ? ` als ${season}` : ''}? Im Reifenpreisvergleich von Reifexa sehen Sie ${
    count > 1 ? `die Preise von ${count} Händlern` : 'den aktuellen Händlerpreis'
  }${low ? ` ab ${euro(low)} € pro Reifen` : ''}, inklusive Versandkosten, Lieferzeit und EU-Reifenlabel.`;
  const second = `Der Preisverlauf zeigt, ob jetzt ein guter Kaufzeitpunkt ist – mit dem Preisalarm werden Sie benachrichtigt, sobald der ${bm || 'Reifen'}${
    size ? ` in ${size}` : ''
  } günstiger wird.`;
  return `${first} ${second}`.replace(/\s+/g, ' ').trim();
}

export function buildProductMetadata(p: SeoProduct): Metadata {
  const title = buildProductTitle(p);
  const description = buildProductDescription(p);
  const url = productCanonicalUrl(p.slug);
  const image = safeSeoImageUrl(
    Array.isArray(p.product_image) ? p.product_image[0] : p.product_image
  );
  const alt = `${p.brand_name || ''} ${p.product_name || ''}`.trim() || 'Reifen';

  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    keywords: buildProductKeywords(p),
    alternates: { canonical: url },
    // og:type "product" + product:* tags are rendered by the page as
    // <meta property> (Next's metadata API only knows og:type website/article
    // and writes `other` keys as <meta name>, which Facebook ignores).
    openGraph: {
      locale: 'de_DE',
      url,
      siteName: 'Reifexa.de',
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    // Products without a price are thin pages — keep them out of the index
    // (still followed so link equity flows to size/brand pages).
    robots: isThinProduct(p)
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
        },
  };
}

// ---------------------------------------------------------------- JSON-LD

export function buildProductJsonLd(p: SeoProduct) {
  const url = productCanonicalUrl(p.slug);
  const size = extractSize(p);
  const season = normalizeSeason(p);
  const image = safeSeoImageUrl(
    Array.isArray(p.product_image) ? p.product_image[0] : p.product_image
  );
  const { low, high } = priceRange(p);
  const offers = sellableOffers(p);
  const gtin = String(p.ean || '').replace(/\D/g, '');
  const gtinKey =
    gtin.length === 13
      ? 'gtin13'
      : gtin.length === 12
        ? 'gtin12'
        : gtin.length === 14
          ? 'gtin14'
          : gtin.length === 8
            ? 'gtin8'
            : null;
  const anyInStock = offers.length
    ? offers.some(o => isInStock(o.in_stock))
    : isInStock(p.in_stock);
  const priceValidUntil = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const ls = loadSpeed(p);

  const additionalProperty = [
    size && { '@type': 'PropertyValue', name: 'Reifengröße', value: size },
    ls && { '@type': 'PropertyValue', name: 'Last-/Geschwindigkeitsindex', value: ls },
    season && { '@type': 'PropertyValue', name: 'Saison', value: season },
    p.fuel_class && {
      '@type': 'PropertyValue',
      name: 'EU-Reifenlabel Rollwiderstand',
      value: p.fuel_class,
    },
    p.wet_grip && {
      '@type': 'PropertyValue',
      name: 'EU-Reifenlabel Nasshaftung',
      value: p.wet_grip,
    },
    p.tyre_label_info?.noise_level_db && {
      '@type': 'PropertyValue',
      name: 'Rollgeräusch (dB)',
      value: Number(p.tyre_label_info.noise_level_db) || p.tyre_label_info.noise_level_db,
    },
  ].filter(Boolean);

  // Ratings on our product pages come from the shops' AWIN feeds (mostly
  // reifen.com customer reviews), not from Reifexa visitors. Google's
  // review-snippet rules don't allow marking up ratings collected on other
  // sites, so they are shown on the page (with source) but NOT put into
  // structured data. Set NEXT_PUBLIC_SCHEMA_FEED_RATINGS=1 only for ratings
  // collected on reifexa.de itself.
  const reviewCount = Number(p.review_count || p.rating_count || 0);
  const rating = Number(p.average_rating || 0);
  const hasRating = process.env.NEXT_PUBLIC_SCHEMA_FEED_RATINGS === '1' && rating > 0 && reviewCount > 0;

  // Google requires offers, review or aggregateRating on a Product.
  // Without a price or rating the block would be an error — emit nothing.
  if (!low && !hasRating) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#produkt`,
    url,
    name: [p.brand_name, modelName(p), size, ls].filter(Boolean).join(' '),
    ...(image ? { image: [image] } : {}),
    description: buildProductDescription(p),
    sku: gtin || p.slug,
    ...(gtinKey ? { [gtinKey]: gtin } : {}),
    ...(p.brand_name ? { brand: { '@type': 'Brand', name: p.brand_name } } : {}),
    category: season ? `Reifen > ${season}` : 'Reifen',
    additionalProperty,
    ...(hasRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(rating.toFixed(1)),
            reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(low
      ? {
          offers: {
            '@type': 'AggregateOffer',
            url,
            priceCurrency: 'EUR',
            lowPrice: Number(low.toFixed(2)),
            highPrice: Number((high ?? low).toFixed(2)),
            offerCount: Math.max(1, offers.length),
            availability: anyInStock
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            ...(offers.length
              ? {
                  offers: offers.map(o => ({
                    '@type': 'Offer',
                    url, // our page, never the affiliate link
                    price: Number((o.price as number).toFixed(2)),
                    priceCurrency: 'EUR',
                    priceValidUntil,
                    itemCondition: 'https://schema.org/NewCondition',
                    availability: isInStock(o.in_stock)
                      ? 'https://schema.org/InStock'
                      : 'https://schema.org/OutOfStock',
                    seller: { '@type': 'Organization', name: o.vendor || 'Händler' },
                  })),
                }
              : {}),
          },
        }
      : {}),
  };
}

/** OpenGraph product tags (property=…) for the product page <head>. */
export function productOgTags(p: SeoProduct): Array<[string, string]> {
  const { low } = priceRange(p);
  const offers = sellableOffers(p);
  const inStock = offers.length
    ? offers.some(o => isInStock(o.in_stock))
    : isInStock(p.in_stock);
  const tags: Array<[string, string]> = [['og:type', 'product']];
  if (p.brand_name) tags.push(['product:brand', p.brand_name]);
  tags.push(['product:availability', inStock ? 'in stock' : 'out of stock']);
  tags.push(['product:condition', 'new']);
  if (low) {
    tags.push(['product:price:amount', low.toFixed(2)]);
    tags.push(['product:price:currency', 'EUR']);
  }
  return tags;
}

export type Crumb = { name: string; url: string };

/** Startseite › Sommerreifen › 205/55 R16 Reifen › Continental Reifen › Produkt */
export function buildProductBreadcrumbs(p: SeoProduct): Crumb[] {
  const size = productSize(p);
  const season = seasonForCategory(p.merchant_product_third_category);
  const crumbs: Crumb[] = [{ name: 'Startseite', url: `${SITE_URL}/` }];
  if (season) crumbs.push({ name: season.label, url: `${SITE_URL}/${season.slug}` });
  if (size) crumbs.push({ name: `${sizeLabel(size)} Reifen`, url: sizeUrl(size) });
  if (p.brand_name) crumbs.push({ name: `${p.brand_name} Reifen`, url: brandUrl(p.brand_name) });
  crumbs.push({
    name: [p.brand_name, modelName(p)].filter(Boolean).join(' ') || 'Produkt',
    url: productCanonicalUrl(p.slug),
  });
  return crumbs;
}

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}
