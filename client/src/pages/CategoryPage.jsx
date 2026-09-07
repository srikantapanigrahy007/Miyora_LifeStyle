import { useParams, Link } from 'react-router-dom';
import { useCategory, useCategories } from '../hooks/useCategories';
import ProductListing from '../components/product/ProductListing';
import { FullPageSpinner } from '../components/common/Spinner';
import ErrorState from '../components/common/ErrorState';
import { cn } from '../utils/cn';

export default function CategoryPage() {
  const { slug } = useParams();
  const { data: category, isLoading, isError, refetch } = useCategory(slug);
  const { data: allCategories } = useCategories();

  if (isLoading) return <FullPageSpinner />;
  if (isError || !category) {
    return <ErrorState title="Category not found" message="This category may have moved or no longer exists." onRetry={refetch} />;
  }

  const subcategories = (allCategories || []).filter(
    (c) => c.parentCategory && String(c.parentCategory) === String(category._id)
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl text-ink sm:text-3xl">{category.name}</h1>
        {category.description && <p className="mt-1 max-w-2xl text-sm text-ink-soft">{category.description}</p>}
      </div>

      {subcategories.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {subcategories.map((sub) => (
            <Link
              key={sub._id}
              to={`/category/${sub.slug}`}
              className={cn(
                'rounded-full border border-line px-4 py-1.5 text-sm text-ink-soft transition hover:border-ink hover:text-ink'
              )}
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      <ProductListing
        baseFilters={{ category: category._id }}
        hiddenFilterKeys={['category']}
        emptyMessage="No products in this category yet."
      />
    </div>
  );
}
