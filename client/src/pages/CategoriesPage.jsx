import { useCategories } from '../hooks/useCategories';
import CategoryCard from '../components/category/CategoryCard';
import Skeleton from '../components/common/Skeleton';
import ErrorState from '../components/common/ErrorState';
import EmptyState from '../components/common/EmptyState';

export default function CategoriesPage() {
  const { data: categories, isLoading, isError, refetch } = useCategories();

  return (
    <div>
      <h1 className="font-display mb-6 text-2xl text-ink sm:text-3xl">Shop by Category</h1>

      {isLoading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      )}

      {isError && <ErrorState message="We couldn't load categories." onRetry={refetch} />}

      {!isLoading && !isError && (!categories || categories.length === 0) && (
        <EmptyState title="No categories available yet" />
      )}

      {!isLoading && !isError && categories && categories.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <CategoryCard key={category._id} category={category} />
          ))}
        </div>
      )}
    </div>
  );
}
