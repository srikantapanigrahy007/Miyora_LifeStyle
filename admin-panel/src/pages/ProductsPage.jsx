import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search, Star } from 'lucide-react';
import {
  useAdminProducts,
  useAdminCategories,
  useAdminBrands,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from '../hooks/useAdminCatalog';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import ImageWithFallback from '../components/common/ImageWithFallback';
import Pagination from '../components/common/Pagination';
import Modal from '../components/admin/Modal';
import ConfirmDialog from '../components/admin/ConfirmDialog';
import ProductForm from '../components/ProductForm';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { formatCurrency } from '../utils/formatCurrency';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sellerFilter = searchParams.get('seller') || '';

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [isActive, setIsActive] = useState('');
  const [featured, setFeatured] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [formTarget, setFormTarget] = useState(null); // null | 'new' | product
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const { data: categories } = useAdminCategories();
  const { data: brands } = useAdminBrands();

  const params = {
    page,
    limit: 20,
    search: search || undefined,
    category: category || undefined,
    brand: brand || undefined,
    isActive: isActive || undefined,
    featured: featured || undefined,
    seller: sellerFilter || undefined,
    sort,
  };
  const { data, isLoading, isError, refetch } = useAdminProducts(params);
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const activeMutation = formTarget === 'new' ? createProduct : updateProduct;

  function handleSubmit(payload) {
    if (formTarget === 'new') {
      createProduct.mutate(payload, { onSuccess: () => setFormTarget(null) });
    } else {
      updateProduct.mutate({ id: formTarget._id, ...payload }, { onSuccess: () => setFormTarget(null) });
    }
  }

  function handleDelete() {
    setDeleteError('');
    deleteProduct.mutate(deleteTarget._id, {
      onSuccess: () => setDeleteTarget(null),
      onError: (err) => setDeleteError(err.response?.data?.message || 'Could not delete this product.'),
    });
  }

  function toggleActive(product) {
    updateProduct.mutate({ id: product._id, isActive: !product.isActive });
  }

  function toggleFeatured(product) {
    updateProduct.mutate({ id: product._id, isFeatured: !product.isFeatured });
  }

  function clearSellerFilter() {
    const next = new URLSearchParams(searchParams);
    next.delete('seller');
    setSearchParams(next);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl text-ink">Products</h1>
        <Button onClick={() => setFormTarget('new')}>
          <Plus size={16} /> Create Product
        </Button>
      </div>

      {sellerFilter && (
        <div className="flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-700">
          Filtered by seller
          <button type="button" onClick={clearSellerFilter} className="font-semibold underline">
            Clear
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search products"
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
        <select value={featured} onChange={(e) => { setFeatured(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">Featured &amp; not</option>
          <option value="true">Featured only</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name_asc">Name A-Z</option>
        </select>
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load products." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Brand</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Featured</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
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
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => toggleFeatured(p)} aria-label="Toggle featured">
                        <Star size={16} className={p.isFeatured ? 'fill-brand-500 text-brand-500' : 'text-ink-soft/40'} />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => setFormTarget(p)} className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-ink">
                          <Pencil size={12} /> Edit
                        </button>
                        <button type="button" onClick={() => { setDeleteError(''); setDeleteTarget(p); }} className="flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-red-600">
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {data.products.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-sm text-ink-soft">No products match these filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal open={Boolean(formTarget)} title={formTarget === 'new' ? 'Create Product' : 'Edit Product'} onClose={() => setFormTarget(null)} wide>
        {formTarget && (
          <ProductForm
            initial={formTarget === 'new' ? null : formTarget}
            onSubmit={handleSubmit}
            onCancel={() => setFormTarget(null)}
            submitting={activeMutation.isPending}
            error={activeMutation.error?.response?.data?.message}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name}?`}
        message={deleteError || 'This permanently removes the product. This cannot be undone.'}
        confirmLabel="Delete"
        loading={deleteProduct.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
