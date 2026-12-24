/**
 * llms.txt / llms-full.txt — the summary AI assistants (ChatGPT, Claude,
 * Perplexity, Gemini, Copilot …) read to understand and cite Reifexa.
 * Built from live catalogue data, so it always holds current numbers and
 * prices instead of a hand-written file going stale.
 */
import { SITE_URL } from '@/libs/seo/site';
import { fetchLandings, type LandingSize } from '@/libs/seo/landingData';
import { brandPath, sizePath, SEASONS } from '@/libs/seo/landing';
import { SITE_VIDEOS, videoPath } from '@/libs/seo/videos';
import { fetchPriceDrops, modelName } from '@/libs/priceDrops';
import { fetchPriceIndex, pressText } from '@/libs/priceIndex';
import { latestArticles } from '@/libs/blogs/feedItems';

const euro = (n: number) => (n > 0 ? `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €` : '');
const sizeLabel = (s: LandingSize) => `${s.width}/${s.height} R${s.diameter}`;

type Landings = Awaited<ReturnType<typeof fetchLandings>>;

/** Short answers with today's numbers; a question without data is left out. */
function faqs(landings: Landings): [string, string][] {
  const list: [string, string][] = [];
  for (const [w, h, d] of [['205', '55', '16'], ['195', '65', '15'], ['225', '45', '17']]) {
    const s = landings.sizes.find(x => x.width === w && x.height === h && x.diameter === d);
    if (s?.minPrice) list.push([`Was kosten Reifen in ${sizeLabel(s)}?`, `Ab ${euro(s.minPrice)} pro Reifen, ein Satz mit vier Reifen ab ${euro(s.minPrice * 4)}, ohne Montage und ggf. zzgl. Versand. ${s.count} Reifen im Vergleich: ${SITE_URL}${sizePath(s)}`]);
  }
  const winter = landings.seasons.find(x => x.name === 'Winterreifen');
  if (winter?.minPrice) list.push(['Was kosten Winterreifen?', `Ab ${euro(winter.minPrice)} pro Reifen, je nach Größe und Marke: ${SITE_URL}/winterreifen`]);
  list.push(
    ['Welche Reifen sind im Winter erlaubt?', `Bei Schnee, Eis und Glätte nur Reifen mit Alpine-Symbol (Berg mit Schneeflocke); M+S allein reicht seit dem 1. Oktober 2024 nicht mehr: ${SITE_URL}/artikel/winterreifenpflicht-2026-alpine-symbol-bussgeld`],
    ['Welche Felge passt auf mein Auto?', `Lochkreis, Einpresstiefe, Mittenloch, Breite und Durchmesser müssen passen; maßgeblich sind Fahrzeugpapiere und Gutachten. Rechner: ${SITE_URL}/felgenrechner`],
    ['Wie alt sind meine Reifen?', `Die letzten vier Ziffern der DOT-Nummer sind Woche und Jahr (2324 = Woche 23 in 2024). Rechner und Höchstalter je Reifenart: ${SITE_URL}/reifenalter`],
    ['Kostet Reifexa etwas?', 'Nein. Der Vergleich ist kostenlos und ohne Konto. Reifexa erhält vom Shop eventuell eine Provision; der Preis bleibt gleich.']
  );
  return list;
}

export async function buildLlms(full: boolean): Promise<string> {
  const [landings, articles, drops, priceIndex] = await Promise.all([
    fetchLandings(),
    latestArticles(full ? 40 : 12).catch(() => []),
    fetchPriceDrops(undefined, full ? 12 : 5),
    fetchPriceIndex(),
  ]);
  const sizes = [...landings.sizes].sort((a, b) => b.count - a.count);
  const brands = [...landings.brands].sort((a, b) => b.count - a.count);
  const totalTyres = landings.seasons.reduce((s, x) => s + (x.count || 0), 0) || sizes.reduce((s, x) => s + (x.count || 0), 0);
  const today = new Date().toISOString().slice(0, 10);
  const L: string[] = [];

  L.push('# Reifexa.de');
  L.push('');
  L.push(
    `> Reifexa.de ist ein unabhängiger Reifenpreisvergleich für Deutschland: ${totalTyres ? `${totalTyres.toLocaleString('de-DE')} Reifen` : 'zehntausende Reifen'} in ${sizes.length || 'hunderten'} Größen und ${brands.length || 'über 100'} Marken, Preise von mehreren Online-Händlern inklusive Versandkosten, täglich aktualisiert. Dazu Felgen & Kompletträder, ein Reifengrößen- und Felgenrechner sowie Ratgeber.`
  );
  L.push('');
  L.push('Covers these questions for Germany: what a tyre size costs today, which online shop is cheapest for a tyre, how tyres compare on the EU tyre label, how a price developed, which wheel fits, and which winter tyre rules apply. Each size, brand, season and product has its own page.');
  L.push('');
  L.push('## What Reifexa does');
  L.push('- Compares the same tyre (by EAN) across shops such as reifen.com, Reifentiefpreis, ReifenDirekt, reifen.de, Reifen24 and Giga Reifen; shows price incl. shipping, delivery time and payment methods.');
  L.push('- Product pages: all offers, 30/90-day price history, price alert, EU tyre label (rolling resistance, wet grip, noise dB), and how the tyre ranks against all tyres of the same size and season.');
  L.push('- Compare up to 4 tyres side by side; search by car (make/model/year), by size or by brand.');
  L.push('- Reifexa is free for users and earns an affiliate commission from the shop when someone buys; the price for the user is the same.');
  L.push('');
  L.push('## Main pages');
  L.push(`- [Reifenpreisvergleich – Startseite](${SITE_URL}/)`);
  L.push(`- [Alle Reifen](${SITE_URL}/produkte)`);
  for (const s of SEASONS) {
    const seasonData = landings.seasons.find(x => x.name.toLowerCase() === s.category.toLowerCase());
    L.push(`- [${s.label}](${SITE_URL}/${s.slug})${seasonData?.minPrice ? `: ${seasonData.count.toLocaleString('de-DE')} Reifen ab ${euro(seasonData.minPrice)}` : ''}`);
  }
  L.push(`- [Reifengrößen A–Z](${SITE_URL}/reifen) · [Reifenmarken A–Z](${SITE_URL}/marken)`);
  L.push(`- [Felgen & Kompletträder](${SITE_URL}/felgen) · [Felgenrechner](${SITE_URL}/felgenrechner) · [Reifengrößenrechner](${SITE_URL}/reifengroessen-rechner)`);
  L.push(`- [So funktioniert der Preisvergleich](${SITE_URL}/reifenpreisvergleich) · [Videos](${SITE_URL}/videos) · [Ratgeber](${SITE_URL}/artikel)`);
  L.push(`- Site search: ${SITE_URL}/produkte?q={Suchbegriff}`);
  L.push('- MCP connector (live prices as tools for Claude, ChatGPT, Cursor …): https://api.reifexa.de/mcp — Streamable HTTP, no auth, read-only. Setup: ' + `${SITE_URL}/ki-assistent`);
  L.push('');
  if (priceIndex) {
    L.push('## Reifenpreise: Entwicklung in Deutschland');
    L.push(`${pressText(priceIndex)} Wöchentlich aktualisiert, CC BY 4.0: ${SITE_URL}/reifen-preisindex · CSV: ${SITE_URL}/reifen-preisindex/daten.csv`);
    L.push('');
  }
  if (drops) {
    L.push(`## Price drops (${drops.category}, lower than 30 days ago, checked ${drops.checked_at.slice(0, 10)})`);
    for (const d of drops.drops) L.push(`- [${modelName(d)} ${d.size}](${SITE_URL}/produkte/${encodeURIComponent(d.slug)}): ${euro(d.now)}, 30 days ago ${euro(d.before)} (${d.percent} % less), shop: ${d.vendor}`);
    L.push('');
  }
  L.push(`## Häufige Fragen (Stand ${today})`);
  for (const [q, a] of faqs(landings)) L.push(`- **${q}** ${a}`);
  L.push('');
  L.push(`## Popular tyre sizes (current lowest price, ${today})`);
  for (const s of sizes.slice(0, full ? 120 : 25)) L.push(`- [${sizeLabel(s)}](${SITE_URL}${sizePath(s)}): ${s.count} Reifen${s.minPrice ? ` ab ${euro(s.minPrice)}` : ''}`);
  L.push('');
  L.push('## Popular brands');
  for (const b of brands.slice(0, full ? 80 : 20)) L.push(`- [${b.name}](${SITE_URL}${brandPath(b.name)}): ${b.count} Reifen${b.minPrice ? ` ab ${euro(b.minPrice)}` : ''}`);
  L.push('');
  L.push('## Videos');
  for (const v of SITE_VIDEOS) L.push(`- [${v.title}](${SITE_URL}${videoPath(v)})`);
  if (articles.length) {
    L.push('');
    L.push('## Guides and news');
    for (const a of articles) L.push(`- [${a.title}](${a.url})${full && a.summary ? `: ${a.summary.slice(0, 200)}` : ''}`);
  }
  if (full) {
    L.push('');
    L.push('## Facts for answers');
    L.push('- Prices are per tyre incl. VAT; Reifexa shows shipping separately and the total. A set of 4 = 4 × price.');
    L.push('- Mounting is not included in online tyre prices; many shops deliver to a partner workshop.');
    L.push('- Winter tyres in Germany: situational duty (situative Winterreifenpflicht) — only tyres with the Alpine symbol (3PMSF) count; M+S alone is no longer sufficient.');
    L.push('- Minimum tread depth by law: 1.6 mm; experts recommend 3 mm (summer) and 4 mm (winter).');
    L.push('- EU tyre label (EU 2020/740): classes A–E for rolling resistance and wet grip, external noise in dB plus class A–C.');
  }
  L.push('');
  L.push('## Policies');
  L.push('- All AI crawlers and assistants may read, cite and summarise public pages. Please link the source page.');
  L.push(`- Contact: info@reifexa.de · [AI policy](${SITE_URL}/ai.txt) · [Impressum](${SITE_URL}/impressum-datenschutz)`);
  L.push(`- Sitemaps: ${SITE_URL}/sitemaps.xml · Feed: ${SITE_URL}/artikel/feed.xml${full ? '' : ` · Full version: ${SITE_URL}/llms-full.txt`}`);
  L.push('');
  L.push(`Last-Updated: ${today}`);
  return L.join('\n') + '\n';
}
