import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useSellerOrders } from '../hooks/useSellerOrders';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { formatCurrency } from '../utils/formatCurrency';

const ORDER_STATUS_TONE = {
  PLACED: 'neutral',
  CONFIRMED: 'brand',
  PACKED: 'brand',
  SHIPPED: 'brand',
  OUT_FOR_DELIVERY: 'brand',
  DELIVERED: 'success',
  CANCELLED: 'danger',
  PAYMENT_REVIEW_REQUIRED: 'warning',
};
const PAYMENT_STATUS_TONE = { PENDING: 'warning', PAID: 'success', FAILED: 'danger', REFUNDED: 'neutral' };
// This is the seller's own fulfillment progress on their items, deliberately
// separate from the order-level "Status" column next to it — see
// OrderDetailPage.jsx for why updating one never moves the other.
const ITEM_STATUS_TONE = { PLACED: 'neutral', PACKED: 'brand', SHIPPED: 'brand', DELIVERED: 'success' };

export default function OrdersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const params = { page, limit: 20, search: search || undefined, status: status || undefined };
  const { data, isLoading, isError, refetch } = useSellerOrders(params);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-ink">Orders</h1>
      <p className="text-xs text-ink-soft">
        Showing only the items in each order that belong to your store.
      </p>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search order number"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
          />
        </div>
        {/* Filters by YOUR item status (see getSellerOrders), not the order-level
            status next to it — a seller's update never becomes CONFIRMED/OUT_FOR_
            DELIVERY/CANCELLED, so those were never valid options here; offering
            them just produced empty results no matter what you'd changed. */}
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All statuses (your items)</option>
          <option value="PLACED">Placed</option>
          <option value="PACKED">Packed</option>
          <option value="SHIPPED">Shipped</option>
          <option value="DELIVERED">Delivered</option>
        </select>
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load your orders." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Your Amount</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Your Items</th>
                  <th className="px-4 py-3 font-medium">Order Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o._id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      <Link to={`/orders/${o._id}`} className="font-medium text-brand-600 hover:underline">
                        {o.orderNumber}
                      </Link>
                      <p className="text-xs text-ink-soft">{o.itemCount} item{o.itemCount === 1 ? '' : 's'}</p>
                    </td>
                    <td className="px-4 py-3 text-ink">{formatCurrency(o.sellerAmount)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={PAYMENT_STATUS_TONE[o.paymentStatus] || 'neutral'}>{o.paymentStatus}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(o.itemStatuses || []).map((s) => (
                          <Badge key={s} tone={ITEM_STATUS_TONE[s] || 'neutral'}>{s}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={ORDER_STATUS_TONE[o.orderStatus] || 'neutral'}>{o.orderStatus.replace(/_/g, ' ')}</Badge>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
                {data.orders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-soft">No orders yet.</td>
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
