import { useState } from 'react';
import { Search, Check, X as XIcon, Pencil } from 'lucide-react';
import { useSellerInventory, useUpdateSellerInventoryStock } from '../hooks/useSellerInventory';
import { useCategoryOptions } from '../hooks/useCatalogOptions';
import Badge from '../components/common/Badge';
import ImageWithFallback from '../components/common/ImageWithFallback';
import Pagination from '../components/common/Pagination';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';

const STATUS_TONE = { IN_STOCK: 'success', LOW_STOCK: 'warning', OUT_OF_STOCK: 'danger' };
const STATUS_LABEL = { IN_STOCK: 'In Stock', LOW_STOCK: 'Low Stock', OUT_OF_STOCK: 'Out of Stock' };

function StockCell({ row }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(row.stock);
  const updateStock = useUpdateSellerInventoryStock();

  if (!editing) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-ink">{row.stock}</span>
        <button type="button" onClick={() => { setValue(row.stock); setEditing(true); }} className="text-ink-soft hover:text-ink" aria-label="Edit stock">
          <Pencil size={12} />
        </button>
      </div>
    );
  }

  function save() {
    const stock = Math.max(0, Number(value) || 0);
    updateStock.mutate(
      { productId: row.productId, variantId: row.variantId, stock },
      { onSuccess: () => setEditing(false) }
    );
  }

  return (
    <div className="flex items-center gap-1">
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-20 rounded-lg border border-line px-2 py-1 text-sm focus:border-brand-400 focus:outline-none"
      />
      <button type="button" onClick={save} disabled={updateStock.isPending} className="flex h-7 w-7 items-center justify-center rounded-full text-emerald-600 hover:bg-emerald-50">
        <Check size={14} />
      </button>
      <button type="button" onClick={() => setEditing(false)} className="flex h-7 w-7 items-center justify-center rounded-full text-ink-soft hover:bg-paper-muted">
        <XIcon size={14} />
      </button>
    </div>
  );
}

export default function InventoryPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data: categories } = useCategoryOptions();
  const params = { page, limit: 20, search: search || undefined, category: category || undefined, status: status || undefined };
  const { data, isLoading, isError, refetch } = useSellerInventory(params);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-ink">Inventory</h1>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by product name or SKU"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
          />
        </div>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All categories</option>
          {(categories || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All stock levels</option>
          <option value="LOW_STOCK">Low stock</option>
          <option value="OUT_OF_STOCK">Out of stock</option>
          <option value="IN_STOCK">In stock</option>
        </select>
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load your inventory." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Variant</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Threshold</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={`${row.productId}-${row.variantId || 'base'}`} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-paper-muted">
                          <ImageWithFallback src={row.image} alt={row.productName} className="h-full w-full object-cover" />
                        </div>
                        <span className="line-clamp-2 max-w-[200px] font-medium text-ink">{row.productName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{row.sku}</td>
                    <td className="px-4 py-3 text-ink-soft">{row.variantLabel || '—'}</td>
                    <td className="px-4 py-3">
                      <StockCell row={row} />
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{row.lowStockThreshold}</td>
                    <td className="px-4 py-3">
                      <Badge tone={STATUS_TONE[row.status]}>{STATUS_LABEL[row.status]}</Badge>
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-soft">No inventory rows match these filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
