import { useBrands } from '../hooks/useBrands';
import BrandCard from '../components/brand/BrandCard';
import Skeleton from '../components/common/Skeleton';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';

export default function BrandsPage() {
  const { data: brands, isLoading, isError, refetch } = useBrands();

  return (
    <div>
      <h1 className="font-display mb-6 text-2xl text-ink sm:text-3xl">Featured Brands</h1>

      {isLoading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      )}

      {isError && <ErrorState message="We couldn't load brands." onRetry={refetch} />}

      {!isLoading && !isError && (!brands || brands.length === 0) && <EmptyState title="No brands available yet" />}

      {!isLoading && !isError && brands && brands.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {brands.map((brand) => (
            <BrandCard key={brand._id} brand={brand} />
          ))}
        </div>
      )}
    </div>
  );
}
