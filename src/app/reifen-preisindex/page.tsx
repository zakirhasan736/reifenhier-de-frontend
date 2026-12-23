import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import JsonLd from '@/components/seo/JsonLd';
import PressBox from '@/components/priceindex/PressBox';
import PriceIndexChart from '@/components/priceindex/PriceIndexChart';
import { direction, fetchPriceIndex, finishedDay, INDEX_SEASONS, longDate, monthYear, num, pressText, seasonFacts, signed, type SeasonFacts } from '@/libs/priceIndex';
import { SEASONS, sizeSeasonPath } from '@/libs/seo/landing';
import { SITE_URL } from '@/libs/seo/site';

export const revalidate = 3600;
const URL = `${SITE_URL}/reifen-preisindex`;
const LICENSE = 'https://creativecommons.org/licenses/by/4.0/deed.de';

export async function generateMetadata(): Promise<Metadata> {
  const index = await fetchPriceIndex();
  const month = index ? ` ${monthYear(index.day)}` : '';
  const title = `Reifenpreise: Entwicklung${month} | Reifexa Preisindex`;
  const description = 'Werden Reifen teurer oder günstiger? Preisentwicklung für Winterreifen, Sommerreifen und Ganzjahresreifen in Deutschland, jede Woche neu berechnet.';
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: URL },
    // without numbers the page has nothing to offer: keep it out of the index until the first calculation
    robots: { index: Boolean(index), follow: true },
    openGraph: { title, description, url: URL, locale: 'de_DE', type: 'article' },
  };
}

const card = 'rounded-[18px] border border-[#E9ECF3] bg-white p-5 md:p-6';
const h2 = 'text-[22px] font-semibold leading-[125%] text-[#16171A] md:text-[26px]';

export default async function PriceIndexPage() {
  const index = await fetchPriceIndex();
  const crumbs = [{ name: 'Startseite', url: SITE_URL }, { name: 'Reifen-Preisindex', url: URL }];
  if (!index) {
    return (
      <main>
        <Breadcrumbs crumbs={crumbs} />
        <div className="custom-container py-12">
          <h1 className="text-[30px] font-semibold text-[#16171A]">Reifen-Preisindex</h1>
          <p className="mt-3 text-[16px] text-[#404042]">Die Zahlen werden gerade berechnet. Bitte schauen Sie später noch einmal vorbei.</p>
          <Link href="/produkte" className="mt-5 inline-block font-semibold !text-primary-100 underline">Aktuelle Reifenpreise vergleichen</Link>
        </div>
      </main>
    );
  }
  const facts = INDEX_SEASONS.map(s => seasonFacts(index, s.name)).filter((f): f is SeasonFacts => !!f);
  const text = pressText(index);
  const start = index.weeks[0].day;
  const faqs = facts.flatMap(f => [
    {
      q: `Werden ${f.season} gerade teurer oder günstiger?`,
      a: f.month == null
        ? `Seit dem ${longDate(f.start)} sind die Preise ${direction(f.sinceStart)} (${signed(f.sinceStart)}).`
        : `In den letzten vier Wochen sind die günstigsten Preise für ${f.season} ${direction(f.month)} (${signed(f.month)}). Stand: ${longDate(finishedDay(index))}.`,
    },
  ]);
  const winter = facts.find(f => f.season === 'Winterreifen');
  if (winter) faqs.push({ q: 'Wann waren Winterreifen am günstigsten?', a: `Seit Beginn der Messung am ${longDate(winter.start)} stand der Index am ${longDate(winter.low.day)} am tiefsten, bei ${num(winter.low.values.Winterreifen as number)}. Ein ganzes Jahr liegt noch nicht vor.` });
  const seasonSlug = (name: string) => SEASONS.find(s => s.category === name)?.slug;

  return (
    <main className="bg-[#F6F8FC] pb-14">
      <Breadcrumbs crumbs={crumbs} />
      <div className="custom-container flex flex-col gap-6 pt-4">
        <header>
          <h1 className="text-[30px] font-semibold leading-[115%] text-[#16171A] md:text-[42px]">So entwickeln sich die Reifenpreise</h1>
          <p className="mt-3 max-w-[760px] !text-[16px] !leading-[160%] text-[#404042] md:!text-[17px]">{text}</p>
          <p className="mt-2 !text-[14px] text-[#5A5B61]">Jede Woche neu berechnet, letzte Daten vom {longDate(index.day)}</p>
        </header>

        <section aria-label="Aktueller Stand" className="grid gap-3 sm:grid-cols-3">
          {facts.map(f => (
            <div key={f.season} className="rounded-[18px] border border-[#E9ECF3] bg-white p-5 max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:items-center max-sm:gap-x-3 max-sm:p-4">
              <h2 className="text-[15px] font-semibold text-[#404042]">{f.season}</h2>
              <p className="mt-1 !text-[32px] font-semibold !leading-[120%] text-[#16171A] max-sm:row-span-2 max-sm:mt-0 max-sm:!text-[26px]">{signed(f.month ?? f.sinceStart)}</p>
              <p className="!text-[14px] text-[#5A5B61] max-sm:col-start-1">{f.month == null ? `seit ${longDate(f.start)}` : 'in vier Wochen'}</p>
              <Link href={`/${seasonSlug(f.season)}`} className="mt-3 inline-block max-sm:col-span-2 max-sm:mt-2 text-[14px] font-semibold !text-primary-100 hover:underline">{f.season} vergleichen</Link>
            </div>
          ))}
        </section>

        <section className={card}>
          <h2 className={h2}>Preisindex seit {longDate(start)}</h2>
          <p className="mb-5 mt-1 !text-[15px] text-[#404042]">{longDate(start)} = 100. Ein Wert von 98 bedeutet: 2 Prozent günstiger als zu Beginn.</p>
          <PriceIndexChart index={index} />
          <details className="mt-5 border-t border-[#EEF0F4] pt-4">
            <summary className="cursor-pointer text-[15px] font-semibold text-primary-100">Alle Werte als Tabelle</summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[440px] text-left text-[14px] text-[#16171A]">
                <thead><tr className="border-b border-[#E4E7EE] text-[#5A5B61]"><th className="py-2 pr-3 font-semibold">Woche bis</th>{INDEX_SEASONS.map(s => <th key={s.name} className="py-2 pr-3 text-right font-semibold">{s.name}</th>)}</tr></thead>
                <tbody>
                  {[...index.weeks].reverse().map(w => (
                    <tr key={w.day} className="border-b border-[#F0F2F6]">
                      <th scope="row" className="py-2 pr-3 font-medium">{longDate(w.day)}{w.final ? '' : ' (vorläufig)'}</th>
                      {INDEX_SEASONS.map(s => <td key={s.name} className="py-2 pr-3 text-right tabular-nums">{w.values[s.name] == null ? 'zu wenig Daten' : num(w.values[s.name] as number)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        {index.sizes.length ? (
          <section className={card}>
            <h2 className={h2}>Preise der häufigsten Größen</h2>
            <p className="mb-4 mt-1 !text-[15px] text-[#404042]">Pro Reifen, jeweils der günstigste Shop. „Mittlerer Preis“ heißt: Die Hälfte der Reifen kostet weniger, die Hälfte mehr.</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[14.5px] text-[#16171A]">
                <thead>
                  <tr className="border-b border-[#E4E7EE] text-[13.5px] text-[#5A5B61]">
                    <th className="py-2 pr-3 font-semibold">Größe</th><th className="py-2 pr-3 font-semibold">Reifenart</th><th className="py-2 pr-3 text-right font-semibold">Günstigster</th><th className="py-2 pr-3 text-right font-semibold">Mittlerer Preis</th><th className="py-2 text-right font-semibold">4 Wochen</th>
                  </tr>
                </thead>
                <tbody>
                  {index.sizes.map(s => {
                    const [width, rest] = s.size.split('/');
                    const [height, diameter] = rest.split(' R');
                    const slug = seasonSlug(s.season);
                    return (
                      <tr key={`${s.size}${s.season}`} className="border-b border-[#F0F2F6]">
                        <th scope="row" className="whitespace-nowrap py-2.5 pr-3 font-semibold">{slug ? <Link href={sizeSeasonPath({ width, height, diameter }, slug)} className="!text-primary-100 hover:underline">{s.size}</Link> : s.size}</th>
                        <td className="py-2.5 pr-3">{s.season}</td>
                        <td className="whitespace-nowrap py-2.5 pr-3 text-right tabular-nums">{num(s.from, 2)} €</td>
                        <td className="whitespace-nowrap py-2.5 pr-3 text-right tabular-nums">{num(s.median, 2)} €</td>
                        <td className="whitespace-nowrap py-2.5 text-right tabular-nums">{s.change28 == null ? 'zu wenig Daten' : signed(s.change28)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        <section className="rounded-[18px] border border-[#C9D6FC] bg-[#EEF3FF] p-5 md:p-6">
          <h2 className={h2}>Für Presse und Blogs</h2>
          <p className="mb-4 mt-1 !text-[15px] text-[#404042]">
            Text, Grafik und Zahlen dürfen Sie frei nutzen (<a href={LICENSE} rel="license noopener" target="_blank" className="!text-primary-100 underline">CC BY 4.0</a>). Bitte nennen Sie „Reifexa.de“ als Quelle.
          </p>
          <PressBox text={text} day={index.day} />
        </section>

        <section className={card}>
          <h2 className={h2}>So rechnen wir</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-[160%] text-[#404042]">
            <li>Grundlage sind die günstigsten Preise, die wir jeden Tag bei unseren Partnershops sehen. Versand und Montage sind nicht enthalten.</li>
            <li>Von Woche zu Woche vergleichen wir nur dieselben Reifen. Neue oder ausverkaufte Modelle verändern den Index also nicht.</li>
            <li>Alle Reifen zählen gleich viel, egal wie oft sie verkauft werden. Alte Lagerware mit DOT-Hinweis und offensichtliche Preisfehler lassen wir weg.</li>
            <li>Abgeschlossene Wochen ändern wir nicht mehr. Die laufende Woche ist vorläufig.</li>
            <li>Shops, mit denen wir nicht zusammenarbeiten, fehlen. Der Index zeigt deshalb nicht den ganzen Markt.</li>
          </ul>
        </section>

        <section className={card}>
          <h2 className={h2}>Häufige Fragen</h2>
          <div className="mt-3 space-y-4">
            {faqs.map(f => (
              <div key={f.q}><h3 className="text-[16px] font-semibold text-[#16171A]">{f.q}</h3><p className="mt-0.5 !text-[15px] !leading-[160%] text-[#404042]">{f.a}</p></div>
            ))}
          </div>
        </section>
      </div>
      <JsonLd id="ld-dataset" data={{
        '@context': 'https://schema.org', '@type': 'Dataset', name: 'Reifen-Preisindex Deutschland', url: URL, inLanguage: 'de', isAccessibleForFree: true, license: LICENSE,
        description: 'Wöchentlicher Index der günstigsten Online-Preise für Winterreifen, Sommerreifen und Ganzjahresreifen in Deutschland, berechnet aus denselben Reifen von Woche zu Woche.',
        creator: { '@type': 'Organization', name: 'Reifexa', url: SITE_URL }, spatialCoverage: 'Deutschland', temporalCoverage: `${start}/${index.day}`, dateModified: index.day,
        variableMeasured: INDEX_SEASONS.map(s => `Preisindex ${s.name}`),
        distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${URL}/daten.csv` }],
      }} />
    </main>
  );
}
