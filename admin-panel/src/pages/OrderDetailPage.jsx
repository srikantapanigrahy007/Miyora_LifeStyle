import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import {
  useAdminOrder,
  useUpdateAdminOrderStatus,
  useRetryAdminOrderStock,
  useRefundAdminOrder,
  useSyncAdminOrderRefund,
  useDecideAdminOrderReturn,
  useMarkAdminOrderReturnReceived,
} from '../hooks/useAdminOrders';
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
// A multi-seller order can have each item at a different fulfillment stage even
// while the order-level status above hasn't moved — this is set by whichever
// seller owns that item (see seller-panel's OrderDetailPage), never by admin.
const ITEM_STATUS_TONE = { PLACED: 'neutral', PACKED: 'brand', SHIPPED: 'brand', DELIVERED: 'success', CANCELLED: 'danger' };
const REFUND_STATUS_TONE = { PROCESSING: 'warning', PROCESSED: 'success', FAILED: 'danger' };
const RETURN_STATUS_TONE = { REQUESTED: 'warning', APPROVED: 'brand', REJECTED: 'danger', RECEIVED: 'success' };

// Forward fulfillment path a paid order can move through here. Only statuses after
// the current one are offered (the server also rejects backward moves). A paid order
// is never cancelled here: the customer cancels it with a refund, or an admin refunds
// it from payment review.
const FORWARD_STATUSES = ['CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export default function OrderDetailPage() {
  const { id } = useParams();
  const { data: order, isLoading, isError, refetch } = useAdminOrder(id);
  const updateStatus = useUpdateAdminOrderStatus();
  const retryStock = useRetryAdminOrderStock();
  const refundOrder = useRefundAdminOrder();
  const syncRefund = useSyncAdminOrderRefund();
  const decideReturn = useDecideAdminOrderReturn();
  const markReturnReceived = useMarkAdminOrderReturnReceived();
  const [statusError, setStatusError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [shortItems, setShortItems] = useState([]);
  const [returnNote, setReturnNote] = useState('');

  if (isLoading) return <FullPageSpinner />;
  if (isError || !order) {
    return <ErrorState title="Order not found" message="This order doesn't exist." onRetry={refetch} />;
  }

  const canAdvance = order.paymentStatus === 'PAID' && !['CANCELLED', 'PAYMENT_REVIEW_REQUIRED', 'DELIVERED'].includes(order.orderStatus);
  const currentIndex = FORWARD_STATUSES.indexOf(order.orderStatus);
  const nextStatuses = canAdvance ? FORWARD_STATUSES.slice(currentIndex + 1 > 0 ? currentIndex + 1 : 0) : [];

  const refundStatus = order.refundStatus || 'NONE';
  const returnStatus = order.returnStatus || 'NONE';
  const actionPending =
    retryStock.isPending || refundOrder.isPending || syncRefund.isPending || decideReturn.isPending || markReturnReceived.isPending;

  function runAction(mutation, variables, successMessage) {
    setActionError('');
    setActionMessage('');
    mutation.mutate(variables, {
      onSuccess: () => setActionMessage(successMessage),
      onError: (err) => setActionError(err.response?.data?.message || 'Something went wrong. Please try again.'),
    });
  }

  function handleRetryStock() {
    setActionError('');
    setActionMessage('');
    retryStock.mutate(order._id, {
      onSuccess: (result) => {
        setShortItems(result.data.shortItems);
        setActionMessage(result.message);
      },
      onError: (err) => setActionError(err.response?.data?.message || 'Could not retry stock.'),
    });
  }

  function handleRefund() {
    if (!window.confirm(`Refund ${formatCurrency(order.totalAmount)} to the customer and cancel this order?`)) return;
    runAction(refundOrder, order._id, 'Refund requested.');
  }

  function handleReturnDecision(decision) {
    runAction(
      decideReturn,
      { id: order._id, decision, note: returnNote.trim() || undefined },
      decision === 'APPROVE' ? 'Return approved.' : 'Return rejected.'
    );
  }

  function handleReturnReceived() {
    if (!window.confirm('Mark the return as received? This restocks the items and refunds the customer.')) return;
    runAction(markReturnReceived, order._id, 'Return received. Refund requested.');
  }

  function handleStatusChange(nextStatus) {
    setStatusError('');
    updateStatus.mutate(
      { id: order._id, orderStatus: nextStatus },
      { onError: (err) => setStatusError(err.response?.data?.message || 'Could not update order status.') }
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {order.orderStatus === 'PAYMENT_REVIEW_REQUIRED' && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Payment received — stock could not be fully allocated</p>
            <p className="mt-1 text-xs text-amber-700">
              {order.cancelledAt
                ? 'The customer cancelled this order before the payment arrived. Refund it to close it.'
                : 'Restock the short items and press Retry stock, or refund the order.'}
            </p>
            {shortItems.length > 0 && (
              <ul className="mt-2 list-disc pl-4 text-xs text-amber-800">
                {shortItems.map((item) => (
                  <li key={item.sku}>
                    {item.productName} ({item.sku}) needs {item.quantity} more in stock
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {!order.cancelledAt && (
                <Button size="sm" variant="outline" disabled={actionPending} onClick={handleRetryStock}>
                  {retryStock.isPending ? 'Retrying...' : 'Retry stock'}
                </Button>
              )}
              {order.paymentStatus === 'PAID' && ['NONE', 'FAILED'].includes(refundStatus) && (
                <Button size="sm" variant="outline" disabled={actionPending} onClick={handleRefund}>
                  {refundOrder.isPending ? 'Refunding...' : 'Refund and cancel'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {(actionError || actionMessage) && (
        <p
          className={`mb-6 rounded-lg px-3 py-2 text-xs font-medium ${
            actionError ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {actionError || actionMessage}
        </p>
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
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-soft">Customer</h2>
          <div className="mb-6 rounded-2xl border border-line bg-white p-4 text-sm text-ink-soft">
            <p className="font-medium text-ink">{order.customer?.name}</p>
            <p>{order.customer?.email}</p>
            {order.customer?.phone && <p>{order.customer.phone}</p>}
          </div>

          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-soft">Items</h2>
          <div className="rounded-2xl border border-line bg-white px-4 sm:px-6">
            {order.items.map((item, idx) => (
              <div
                key={`${item.product}-${item.variantId || idx}`}
                className="flex gap-4 border-b border-line py-4 last:border-0"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-paper-muted">
                  <ImageWithFallback src={item.image} alt={item.productName} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium text-ink">{item.productName}</p>
                  {item.brandName && <p className="text-xs text-ink-soft">{item.brandName}</p>}
                  {Object.entries(item.selectedAttributes || {}).length > 0 && (
                    <p className="text-xs text-ink-soft">
                      {Object.entries(item.selectedAttributes).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-ink-soft">
                    Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                  {item.itemStatus && (
                    <Badge tone={ITEM_STATUS_TONE[item.itemStatus] || 'neutral'} className="mt-1.5">
                      {item.itemStatus}
                    </Badge>
                  )}
                </div>
                <p className="shrink-0 text-sm font-semibold text-ink">{formatCurrency(item.subtotal)}</p>
              </div>
            ))}
          </div>

          <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-ink-soft">Shipping Address</h2>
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
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-soft">Price Details</h2>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <div className="flex justify-between text-ink-soft">
              <span>Subtotal</span>
              <span className="text-ink">{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>Shipping</span>
              <span className="text-ink">{order.shippingAmount ? formatCurrency(order.shippingAmount) : 'Free'}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-line pt-2 text-base font-semibold text-ink">
              <span>Total</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>

          {order.razorpayPaymentId && (
            <p className="mt-3 truncate text-xs text-ink-soft">Payment ref: {order.razorpayPaymentId}</p>
          )}

          {refundStatus !== 'NONE' && (
            <div className="mt-5 border-t border-line pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Refund</p>
                <Badge tone={REFUND_STATUS_TONE[refundStatus] || 'neutral'}>{refundStatus}</Badge>
              </div>
              {order.refundAmount > 0 && <p className="mt-1 text-xs text-ink-soft">Amount: {formatCurrency(order.refundAmount)}</p>}
              {order.refundId && <p className="truncate text-xs text-ink-soft">Refund ref: {order.refundId}</p>}
              {refundStatus === 'FAILED' && order.orderStatus !== 'PAYMENT_REVIEW_REQUIRED' && (
                <Button variant="outline" size="sm" className="mt-2 w-full" disabled={actionPending} onClick={handleRefund}>
                  {refundOrder.isPending ? 'Retrying...' : 'Retry refund'}
                </Button>
              )}
              {refundStatus === 'PROCESSING' && order.refundId && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 w-full"
                  disabled={actionPending}
                  onClick={() => runAction(syncRefund, order._id, 'Refund status updated.')}
                >
                  {syncRefund.isPending ? 'Checking...' : 'Check refund status'}
                </Button>
              )}
            </div>
          )}

          {returnStatus !== 'NONE' && (
            <div className="mt-5 border-t border-line pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Return</p>
                <Badge tone={RETURN_STATUS_TONE[returnStatus] || 'neutral'}>{returnStatus}</Badge>
              </div>
              {order.returnReason && <p className="mt-1 text-xs text-ink-soft">Reason: {order.returnReason}</p>}
              {order.returnDecisionNote && <p className="mt-1 text-xs text-ink-soft">Note: {order.returnDecisionNote}</p>}
              {returnStatus === 'REQUESTED' && (
                <>
                  <textarea
                    value={returnNote}
                    onChange={(e) => setReturnNote(e.target.value)}
                    rows={2}
                    maxLength={300}
                    placeholder="Note for the customer (optional)"
                    className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 text-xs focus:border-brand-400 focus:outline-none"
                  />
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" className="flex-1" disabled={actionPending} onClick={() => handleReturnDecision('APPROVE')}>
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      disabled={actionPending}
                      onClick={() => handleReturnDecision('REJECT')}
                    >
                      Reject
                    </Button>
                  </div>
                </>
              )}
              {returnStatus === 'APPROVED' && (
                <Button variant="outline" size="sm" className="mt-2 w-full" disabled={actionPending} onClick={handleReturnReceived}>
                  {markReturnReceived.isPending ? 'Saving...' : 'Mark return received'}
                </Button>
              )}
            </div>
          )}

          {statusError && (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{statusError}</p>
          )}

          {canAdvance && nextStatuses.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Update status</p>
              <div className="flex flex-col gap-2">
                {nextStatuses.map((s) => (
                  <Button
                    key={s}
                    variant="outline"
                    size="sm"
                    disabled={updateStatus.isPending}
                    onClick={() => handleStatusChange(s)}
                  >
                    Mark as {s.replace(/_/g, ' ')}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {order.paymentStatus !== 'PAID' && order.orderStatus === 'PLACED' && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-2 text-xs text-ink-soft">Payment not yet confirmed — only cancellation is available.</p>
              <Button
                variant="outline"
                size="sm"
                disabled={updateStatus.isPending}
                onClick={() => handleStatusChange('CANCELLED')}
              >
                Cancel order
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
