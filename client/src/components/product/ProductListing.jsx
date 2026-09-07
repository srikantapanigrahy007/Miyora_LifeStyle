import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import ProductFilters from './ProductFilters';
import ProductGrid from './ProductGrid';
import Pagination from '../common/Pagination';

const PAGE_SIZE = 12;

// The single reusable listing surface behind /products, /category/:slug,
// /brand/:slug, and /search — `baseFilters` are fixed and always applied,
// `hiddenFilterKeys` hides the corresponding control since it's not user-editable
// on that page (e.g. the category dropdown on a page that IS a category).
export default function ProductListing({ baseFilters = {}, hiddenFilterKeys = [], emptyMessage }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const editableFilters = {
    category: searchParams.get('category') || undefined,
    brand: searchParams.get('brand') || undefined,
    minPrice: searchParams.get('minPrice') || undefined,
    maxPrice: searchParams.get('maxPrice') || undefined,
    sort: searchParams.get('sort') || 'newest',
  };
  const page = Number(searchParams.get('page')) || 1;

  const params = { ...editableFilters, ...baseFilters, page, limit: PAGE_SIZE };
  const { data, isLoading, isError, refetch } = useProducts(params);

  function updateFilters(patch) {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined || value === '') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });
    next.delete('page');
    setSearchParams(next);
  }

  function goToPage(nextPage) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="flex flex-col gap-8 lg:flex-row">
      <aside className="hidden w-56 shrink-0 lg:block">
        <ProductFilters filters={editableFilters} onChange={updateFilters} hidden={hiddenFilterKeys} />
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-medium text-ink lg:hidden"
          >
            <SlidersHorizontal size={16} /> Filters & Sort
          </button>
          <span className="text-sm text-ink-soft">
            {data?.pagination ? `${data.pagination.total} result${data.pagination.total === 1 ? '' : 's'}` : ''}
          </span>
        </div>

        {mobileFiltersOpen && (
          <div className="mb-6 rounded-2xl border border-line bg-white p-4 lg:hidden">
            <ProductFilters filters={editableFilters} onChange={updateFilters} hidden={hiddenFilterKeys} />
          </div>
        )}

        <ProductGrid
          products={data?.products}
          isLoading={isLoading}
          isError={isError}
          onRetry={refetch}
          emptyMessage={emptyMessage}
        />

        {data?.pagination && data.pagination.totalPages > 1 && (
          <div className="mt-10">
            <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={goToPage} />
          </div>
        )}
      </div>
    </div>
  );
}
