import { useCategories } from '../../hooks/useCategories';
import CategoryCard from '../category/CategoryCard';
import Skeleton from '../common/Skeleton';

export default function CategoryShowcase() {
  const { data: categories, isLoading } = useCategories();
  const topLevel = (categories || []).filter((c) => !c.parentCategory).slice(0, 10);

  if (!isLoading && topLevel.length === 0) return null;

  return (
    <section className="mt-16">
      <h2 className="font-display mb-6 text-2xl text-ink">Shop by Category</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <Skeleton key={i} className="h-32" />
            ))
          : topLevel.map((category) => <CategoryCard key={category._id} category={category} />)}
      </div>
    </section>
  );
}
