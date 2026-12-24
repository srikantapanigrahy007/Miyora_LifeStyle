import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAdminOrders } from '../hooks/useAdminOrders';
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

const ORDER_STATUSES = [
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'PAYMENT_REVIEW_REQUIRED',
];

export default function OrdersPage() {
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [returnStatus, setReturnStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const params = {
    page,
    limit: 20,
    search: search || undefined,
    orderStatus: orderStatus || undefined,
    paymentStatus: paymentStatus || undefined,
    returnStatus: returnStatus || undefined,
    from: from || undefined,
    to: to || undefined,
  };
  const { data, isLoading, isError, refetch } = useAdminOrders(params);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-ink">Orders</h1>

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
        <select value={orderStatus} onChange={(e) => { setOrderStatus(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All order statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={paymentStatus} onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All payment statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PAID">Paid</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
        <select value={returnStatus} onChange={(e) => { setReturnStatus(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
          <option value="">All returns</option>
          <option value="REQUESTED">Return requests</option>
          <option value="APPROVED">Return approved</option>
          <option value="REJECTED">Return rejected</option>
          <option value="RECEIVED">Return received</option>
        </select>
        <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none" />
        <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none" />
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load orders." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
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
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-ink">{o.customerName}</p>
                      <p className="text-xs text-ink-soft">{o.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-ink">{formatCurrency(o.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={PAYMENT_STATUS_TONE[o.paymentStatus] || 'neutral'}>{o.paymentStatus}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={ORDER_STATUS_TONE[o.orderStatus] || 'neutral'}>{o.orderStatus.replace(/_/g, ' ')}</Badge>
                      {o.returnStatus && o.returnStatus !== 'NONE' && (
                        <Badge tone="warning" className="ml-1">RETURN {o.returnStatus}</Badge>
                      )}
                      {o.refundStatus && o.refundStatus !== 'NONE' && (
                        <Badge tone={o.refundStatus === 'FAILED' ? 'danger' : 'neutral'} className="ml-1">REFUND {o.refundStatus}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
                {data.orders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-soft">No orders match these filters.</td>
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
