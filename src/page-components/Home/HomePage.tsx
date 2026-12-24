import AboutUs from '@/components/homepage/AboutUs';
import BannerSection from '@/components/homepage/Banner';
import BrandCategory from '@/components/homepage/BrandCategory';
import MyCarBox from '@/components/homepage/MyCarBox';
import FaqSection from '@/components/homepage/Faq';
import FeaturedProducts from '@/components/homepage/FeaturedProducts';
import HowItWorks from '@/components/homepage/HowItWorks';
import LatestProducts from '@/components/homepage/LatestProducts';
import NewArticles from '@/components/homepage/Blogs';
import CheapestTyres from '@/components/homepage/CheapestTyres';
import WheelsShowcase from '@/components/homepage/WheelsShowcase';
import HolidayGifts from '@/components/holiday/HolidayGifts';
import { getApiBase } from '@/libs/seo/site';
import { HOLIDAY_GUIDES, holidayOf } from '@/libs/holiday';
import { fetchPriceDrops } from '@/libs/priceDrops';
import {
  getCheapestHomeTyres,
  getFeaturedHomeData,
  getHomeBrands,
  getLatestHomeProducts,
} from '@/libs/homeData';

/** Christmas and New Year: only guides that are already published, so no link ends in a 404. */
async function guideExists(slug: string) {
  try {
    // cached like the page: a "no-store" request here would switch off the cache of the homepage
    const res = await fetch(`${getApiBase().replace(/\/$/, '')}/api/blogs/slug/${slug}`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}
async function holidayData(now: Date) {
  const holiday = holidayOf(now);
  if (!holiday) return null;
  const [drops, ...found] = await Promise.all([
    fetchPriceDrops(undefined, 4),
    ...HOLIDAY_GUIDES[holiday].map(g => guideExists(g.slug)),
  ]);
  return { holiday, drops, guides: HOLIDAY_GUIDES[holiday].filter((_, i) => found[i]), now };
}

const HomePageMain = async () => {
  const [festive, featured, cheapest, latestProducts, brands] = await Promise.all([
    holidayData(new Date()),
    getFeaturedHomeData(),
    getCheapestHomeTyres(),
    getLatestHomeProducts(),
    getHomeBrands(),
  ]);

  return (
    <div className="home-page-main-wrapper">
      <BannerSection season={featured.category} />
      <MyCarBox />
      {festive ? <HolidayGifts {...festive} /> : null}
      {cheapest ? <CheapestTyres category={cheapest.category} products={cheapest.products} /> : null}
      <FeaturedProducts
        products={featured.products}
        title={featured.title}
        category={featured.category}
      />
      <NewArticles limit={8} />
      <LatestProducts products={latestProducts} />
      {/* New: wheels — below the tyre sections, hidden until wheels are live */}
      <WheelsShowcase />
      <BrandCategory brands={brands} />
      <AboutUs />
      <HowItWorks />
      <FaqSection />
    </div>
  );
};

export default HomePageMain;
