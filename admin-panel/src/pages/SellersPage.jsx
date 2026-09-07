import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAdminSellers } from '../hooks/useAdminUsers';
import { useUpdateUserStatus } from '../hooks/useAdminUsers';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/admin/ConfirmDialog';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';

export default function SellersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const params = { page, limit: 20, search: search || undefined };
  const { data, isLoading, isError, refetch } = useAdminSellers(params);
  const updateStatus = useUpdateUserStatus();

  function confirmDeactivate() {
    updateStatus.mutate({ id: deactivateTarget._id, isActive: false }, { onSuccess: () => setDeactivateTarget(null) });
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-ink">Sellers</h1>

      <div className="relative max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search sellers"
          className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
        />
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load sellers." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Seller</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Products</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.sellers.map((s) => (
                  <tr key={s._id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{s.name}</td>
                    <td className="px-4 py-3 text-ink-soft">{s.email}</td>
                    <td className="px-4 py-3">
                      <Link to={`/products?seller=${s._id}`} className="text-brand-600 hover:underline">
                        {s.productCount} product{s.productCount === 1 ? '' : 's'}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={s.isActive ? 'success' : 'danger'}>{s.isActive ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(s.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      {s.isActive ? (
                        <button
                          type="button"
                          onClick={() => setDeactivateTarget(s)}
                          className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateStatus.mutate({ id: s._id, isActive: true })}
                          disabled={updateStatus.isPending}
                          className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-emerald-300 hover:text-emerald-700"
                        >
                          Activate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {data.sellers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-soft">
                      No sellers match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title={`Deactivate ${deactivateTarget?.name}?`}
        message="Their storefront listings will remain, but they won't be able to sign in until reactivated."
        confirmLabel="Deactivate"
        loading={updateStatus.isPending}
        onConfirm={confirmDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
