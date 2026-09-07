import ProductCard from './ProductCard';
import { ProductGridSkeleton } from '../common/Skeleton';
import EmptyState from '../common/EmptyState';
import ErrorState from '../common/ErrorState';

export default function ProductGrid({ products, isLoading, isError, onRetry, emptyMessage }) {
  if (isLoading) return <ProductGridSkeleton />;
  if (isError) return <ErrorState message="We couldn't load these products." onRetry={onRetry} />;
  if (!products || products.length === 0) {
    return <EmptyState title="No products found" message={emptyMessage || 'Try adjusting your filters.'} />;
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}
