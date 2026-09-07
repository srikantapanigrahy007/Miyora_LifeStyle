import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Search } from 'lucide-react';
import { useSellerProducts, useUpdateSellerProductStatus } from '../hooks/useSellerProducts';
import { useCategoryOptions, useBrandOptions } from '../hooks/useCatalogOptions';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import ImageWithFallback from '../components/common/ImageWithFallback';
import Pagination from '../components/common/Pagination';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { formatCurrency } from '../utils/formatCurrency';
import { CUSTOMER_URL } from '../constants/config';

export default function ProductsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [isActive, setIsActive] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const { data: categories } = useCategoryOptions();
  const { data: brands } = useBrandOptions();

  const params = {
    page,
    limit: 20,
    search: search || undefined,
    category: category || undefined,
    brand: brand || undefined,
    isActive: isActive || undefined,
    sort,
  };
  const { data, isLoading, isError, refetch } = useSellerProducts(params);
  const updateStatus = useUpdateSellerProductStatus();

  const products = lowStock
    ? (data?.products || []).filter((p) => p.stock > 0 && p.stock <= (p.lowStockThreshold ?? 5))
    : data?.products || [];

  function toggleActive(product) {
    updateStatus.mutate({ id: product._id, isActive: !product.isActive });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl text-ink">My Products</h1>
        <Button as={Link} to="/products/new">
          <Plus size={16} /> Add Product
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search my products"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
          />
        </div>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All categories</option>
          {(categories || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select value={brand} onChange={(e) => { setBrand(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All brands</option>
          {(brands || []).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
        </select>
        <select value={isActive} onChange={(e) => { setIsActive(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name_asc">Name A-Z</option>
        </select>
        <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink-soft">
          <input type="checkbox" checked={lowStock} onChange={(e) => setLowStock(e.target.checked)} className="h-4 w-4 rounded border-line text-brand-500" />
          Low stock only
        </label>
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load your products." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Brand</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-paper-muted">
                          <ImageWithFallback src={p.images?.[0]?.url} alt={p.name} className="h-full w-full object-cover" />
                        </div>
                        <span className="line-clamp-2 max-w-[220px] font-medium text-ink">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{p.sku}</td>
                    <td className="px-4 py-3 text-ink-soft">{p.category?.name || '—'}</td>
                    <td className="px-4 py-3 text-ink-soft">{p.brand?.name || '—'}</td>
                    <td className="px-4 py-3 text-ink">{formatCurrency(p.price)}</td>
                    <td className="px-4 py-3 text-ink">{p.stock}</td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => toggleActive(p)}>
                        <Badge tone={p.isActive ? 'success' : 'danger'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {/* Public storefront product page — a different Vite app
                            entirely, so a hard cross-origin link, not a react-router
                            Link (there is no /products/:slug route in this app). */}
                        <a
                          href={`${CUSTOMER_URL}/products/${p.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-ink-soft hover:text-ink"
                        >
                          View
                        </a>
                        <Link to={`/products/${p._id}/edit`} className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-ink">
                          <Pencil size={12} /> Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-sm text-ink-soft">No products match these filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {data && <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />}
        </>
      )}
    </div>
  );
}
