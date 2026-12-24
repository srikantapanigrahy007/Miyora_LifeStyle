import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useSellerOrder, useUpdateSellerOrderStatus } from '../hooks/useSellerOrders';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import ImageWithFallback from '../components/common/ImageWithFallback';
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
const ITEM_STATUS_TONE = { PLACED: 'neutral', PACKED: 'brand', SHIPPED: 'brand', DELIVERED: 'success', CANCELLED: 'danger' };
const ITEM_STATUS_FLOW = ['PLACED', 'PACKED', 'SHIPPED', 'DELIVERED'];

// Seller may declare THEIR OWN items packed/shipped/delivered — never OUT_FOR_
// DELIVERY (a courier-only event this app has no visibility into), never cancel,
// never touch payment. Marking DELIVERED here is the seller's own report of what
// happened on their end; the customer separately, independently confirms it
// actually arrived (see client's OrderDetailPage) before the order itself is
// considered DELIVERED. See server/src/services/sellerOrder.service.js for the
// enforcement this UI mirrors.
const NEXT_ITEM_STATUS = { PLACED: 'PACKED', PACKED: 'SHIPPED', SHIPPED: 'DELIVERED' };

export default function OrderDetailPage() {
  const { id } = useParams();
  const { data: order, isLoading, isError, refetch } = useSellerOrder(id);
  const updateStatus = useUpdateSellerOrderStatus();
  const [statusError, setStatusError] = useState('');

  if (isLoading) return <FullPageSpinner />;
  if (isError || !order) {
    return <ErrorState title="Order not found" message="This order doesn't exist or has none of your items." onRetry={refetch} />;
  }

  const itemRanks = order.items.map((item) => ITEM_STATUS_FLOW.indexOf(item.itemStatus));
  const lowestRank = itemRanks.includes(-1) ? -1 : Math.min(...itemRanks);
  const nextItemStatus = lowestRank === -1 ? undefined : NEXT_ITEM_STATUS[ITEM_STATUS_FLOW[lowestRank]];
  const canAdvance =
    Boolean(nextItemStatus) && order.paymentStatus === 'PAID' && !['CANCELLED', 'PAYMENT_REVIEW_REQUIRED'].includes(order.orderStatus);

  function handleAdvance() {
    setStatusError('');
    updateStatus.mutate(
      { id: order._id, itemStatus: nextItemStatus },
      { onError: (err) => setStatusError(err.response?.data?.message || 'Could not update status.') }
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {order.orderStatus === 'PAYMENT_REVIEW_REQUIRED' && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-sm text-amber-800">This order is under review and can&apos;t be updated right now.</p>
        </div>
      )}
      {order.orderStatus === 'CANCELLED' && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <AlertTriangle size={20} className="mt-0.5 shrink-0 text-red-600" />
          <p className="text-sm text-red-800">This order was cancelled. Do not pack or ship these items.</p>
        </div>
      )}
      {order.returnStatus && order.returnStatus !== 'NONE' && (
        <div className="mb-6 rounded-2xl border border-line bg-white p-4 text-sm text-ink-soft">
          The customer has a return for this order. Return status: <span className="font-medium text-ink">{order.returnStatus}</span>.
          The admin team handles returns.
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl text-ink">{order.orderNumber}</h1>
          <p className="text-xs text-ink-soft">
            Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={PAYMENT_STATUS_TONE[order.paymentStatus] || 'neutral'}>{order.paymentStatus}</Badge>
          <Badge tone={ORDER_STATUS_TONE[order.orderStatus] || 'neutral'}>{order.orderStatus.replace(/_/g, ' ')}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-soft">Your Items</h2>
          <div className="rounded-2xl border border-line bg-white px-4 sm:px-6">
            {order.items.map((item, idx) => (
              <div key={`${item.product}-${item.variantId || idx}`} className="flex gap-4 border-b border-line py-4 last:border-0">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-paper-muted">
                  <ImageWithFallback src={item.image} alt={item.productName} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium text-ink">{item.productName}</p>
                  {Object.entries(item.selectedAttributes || {}).length > 0 && (
                    <p className="text-xs text-ink-soft">
                      {Object.entries(item.selectedAttributes).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-ink-soft">
                    Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                  <Badge tone={ITEM_STATUS_TONE[item.itemStatus] || 'neutral'} className="mt-1">
                    {item.itemStatus}
                  </Badge>
                </div>
                <p className="shrink-0 text-sm font-semibold text-ink">{formatCurrency(item.subtotal)}</p>
              </div>
            ))}
          </div>

          <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-ink-soft">
            Delivery Details
          </h2>
          <div className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-soft">
            <p className="font-medium text-ink">{order.shippingAddress.fullName}</p>
            <p>
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}
            </p>
            <p>
              {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
            </p>
            <p>{order.shippingAddress.country}</p>
            <p className="mt-1">Phone: {order.shippingAddress.phone}</p>
          </div>
        </div>

        <div className="h-fit rounded-2xl border border-line bg-paper-muted/40 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-soft">Your Amount</h2>
          <p className="mt-2 text-2xl font-semibold text-ink">{formatCurrency(order.sellerAmount)}</p>
          <p className="mt-1 text-xs text-ink-soft">Total for your items only — not the full order value.</p>

          {statusError && (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{statusError}</p>
          )}

          {canAdvance && (
            <Button variant="outline" size="sm" onClick={handleAdvance} disabled={updateStatus.isPending} className="mt-5 w-full">
              {updateStatus.isPending ? 'Updating...' : `Mark as ${nextItemStatus}`}
            </Button>
          )}
          {!canAdvance && order.paymentStatus !== 'PAID' && (
            <p className="mt-5 text-xs text-ink-soft">Payment not yet confirmed — fulfillment actions unlock once paid.</p>
          )}
        </div>
      </div>
    </div>
  );
}
