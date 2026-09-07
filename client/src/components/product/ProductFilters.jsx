import { useCategories } from '../../hooks/useCategories';
import { useBrands } from '../../hooks/useBrands';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'name_asc', label: 'Name: A-Z' },
];

export default function ProductFilters({ filters, onChange, hidden = [] }) {
  const { data: categories } = useCategories();
  const { data: brands } = useBrands();

  const showCategory = !hidden.includes('category');
  const showBrand = !hidden.includes('brand');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <label htmlFor="sort" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-soft">
          Sort by
        </label>
        <select
          id="sort"
          value={filters.sort || 'newest'}
          onChange={(e) => onChange({ sort: e.target.value })}
          className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-400 focus:outline-none"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {showCategory && (
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">Category</p>
          <select
            value={filters.category || ''}
            onChange={(e) => onChange({ category: e.target.value || undefined })}
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-400 focus:outline-none"
          >
            <option value="">All categories</option>
            {categories
              ?.filter((c) => !c.parentCategory)
              .map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>
      )}

      {showBrand && (
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">Brand</p>
          <select
            value={filters.brand || ''}
            onChange={(e) => onChange({ brand: e.target.value || undefined })}
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-400 focus:outline-none"
          >
            <option value="">All brands</option>
            {brands?.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">Price range</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={filters.minPrice || ''}
            onChange={(e) => onChange({ minPrice: e.target.value || undefined })}
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-400 focus:outline-none"
          />
          <span className="text-ink-soft">–</span>
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={filters.maxPrice || ''}
            onChange={(e) => onChange({ maxPrice: e.target.value || undefined })}
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-400 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
