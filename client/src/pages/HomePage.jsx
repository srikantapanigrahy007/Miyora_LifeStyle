import HeroSection from '../components/home/HeroSection';
import CategoryShowcase from '../components/home/CategoryShowcase';
import HomeProductSection from '../components/home/HomeProductSection';
import BrandShowcase from '../components/home/BrandShowcase';
import CollectionsGrid from '../components/home/CollectionsGrid';
import PromoBanner from '../components/home/PromoBanner';

export default function HomePage() {
  return (
    <div>
      <HeroSection />
      <CategoryShowcase />
      <HomeProductSection
        title="Trending Now"
        subtitle="What everyone's adding to their cart"
        queryParams={{ sort: 'rating' }}
        viewAllLink="/products?sort=rating"
      />
      <HomeProductSection
        title="New Arrivals"
        subtitle="Fresh off the shelf"
        queryParams={{ sort: 'newest' }}
        viewAllLink="/products?sort=newest"
      />
      <HomeProductSection
        title="Featured Products"
        subtitle="Hand-picked by our team"
        queryParams={{ featured: 'true' }}
        viewAllLink="/products?featured=true"
      />
      <BrandShowcase />
      <CollectionsGrid />
      <PromoBanner />
      <HomeProductSection
        title="Recommended For You"
        subtitle="More to explore"
        queryParams={{ sort: 'newest', page: 2 }}
        viewAllLink="/products"
      />
    </div>
  );
}
