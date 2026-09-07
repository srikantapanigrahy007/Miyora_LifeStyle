import { useBrands } from '../../hooks/useBrands';
import BrandCard from '../brand/BrandCard';
import Skeleton from '../common/Skeleton';

export default function BrandShowcase() {
  const { data: brands, isLoading } = useBrands();
  const featured = (brands || []).slice(0, 6);

  if (!isLoading && featured.length === 0) return null;

  return (
    <section className="mt-16">
      <h2 className="font-display mb-6 text-2xl text-ink">Featured Brands</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <Skeleton key={i} className="h-28" />
            ))
          : featured.map((brand) => <BrandCard key={brand._id} brand={brand} />)}
      </div>
    </section>
  );
}
