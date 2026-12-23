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
import {
  getCheapestHomeTyres,
  getFeaturedHomeData,
  getHomeBrands,
  getLatestHomeProducts,
} from '@/libs/homeData';

const HomePageMain = async () => {
  const [featured, cheapest, latestProducts, brands] = await Promise.all([
    getFeaturedHomeData(),
    getCheapestHomeTyres(),
    getLatestHomeProducts(),
    getHomeBrands(),
  ]);

  return (
    <div className="home-page-main-wrapper">
      <BannerSection season={featured.category} />
      <MyCarBox />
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
