import { useSearchParams } from 'react-router-dom';
import ProductListing from '../components/product/ProductListing';
import EmptyState from '../components/common/EmptyState';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() || '';

  if (!query) {
    return (
      <div>
        <h1 className="font-display mb-6 text-2xl text-ink sm:text-3xl">Search</h1>
        <EmptyState title="Search for something" message="Try a product name, category, or brand." />
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display mb-6 text-2xl text-ink sm:text-3xl">
        Results for &ldquo;{query}&rdquo;
      </h1>
      <ProductListing
        key={query}
        baseFilters={{ search: query }}
        emptyMessage={`No products matched "${query}". Try a different search.`}
      />
    </div>
  );
}
