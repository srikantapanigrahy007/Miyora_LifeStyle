import { useState } from 'react';
import { useLocation, useParams, Link } from 'react-router-dom';
import { CheckCircle2, PackageCheck } from 'lucide-react';
import { useOrder, useCancelOrder, useConfirmDelivery } from '../hooks/useOrders';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import ImageWithFallback from '../components/common/ImageWithFallback';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import OrderItemReviewAction from '../components/order/OrderItemReviewAction';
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
// while the order-level status above hasn't moved — this is set by the seller who
// owns that item (see seller-panel's OrderDetailPage), not derived from it here.
const ITEM_STATUS_TONE = { PLACED: 'neutral', PACKED: 'brand', SHIPPED: 'brand', DELIVERED: 'success' };

export default function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { data: order, isLoading, isError, refetch } = useOrder(id);
  const cancelOrder = useCancelOrder();
  const confirmDelivery = useConfirmDelivery();
  const [cancelError, setCancelError] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const justPlaced = Boolean(location.state?.justPlaced);

  if (isLoading) return <FullPageSpinner />;
  if (isError || !order) {
    return (
      <ErrorState
        title="Order not found"
        message="This order doesn't exist or you don't have access to it."
        onRetry={refetch}
      />
    );
  }

  // A paid order can never be cancelled here — no refund processing exists yet, so
  // offering a Cancel button that the backend would just reject would be misleading.
  const canCancel = order.orderStatus === 'PLACED' && order.paymentStatus !== 'PAID';
  const paidAndPlaced = order.orderStatus === 'PLACED' && order.paymentStatus === 'PAID';
  const isDelivered = Boolean(order.deliveryConfirmedAt);
  // Every seller has to report their own items delivered before the customer can
  // confirm — see server's confirmDelivery, which enforces this same rule; this
  // just decides whether to show the button at all.
  const allItemsDelivered = order.items.every((item) => item.itemStatus === 'DELIVERED');
  const canConfirmDelivery = !isDelivered && allItemsDelivered && order.paymentStatus === 'PAID' && order.orderStatus !== 'CANCELLED';

  function handleCancel() {
    setCancelError('');
    cancelOrder.mutate(
      { id: order._id, reason: 'Cancelled by customer' },
      { onError: (err) => setCancelError(err.response?.data?.message || 'Could not cancel this order.') }
    );
  }

  function handleConfirmDelivery() {
    setConfirmError('');
    confirmDelivery.mutate(order._id, {
      onError: (err) => setConfirmError(err.response?.data?.message || 'Could not confirm delivery.'),
    });
  }

  return (
    <div className="mx-auto max-w-3xl">
      {isDelivered ? (
        <div className="mb-6 flex flex-col items-center gap-2 rounded-2xl border border-accent-emerald/30 bg-accent-emerald/5 px-6 py-8 text-center">
          <PackageCheck size={40} className="text-accent-emerald" />
          <h1 className="font-display text-2xl text-ink">Delivered</h1>
          <p className="text-sm text-ink-soft">
            You confirmed this order was delivered on{' '}
            {new Date(order.deliveryConfirmedAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
            .
          </p>
        </div>
      ) : (
        justPlaced &&
        order.paymentStatus === 'PAID' && (
          <div className="mb-6 flex flex-col items-center gap-2 rounded-2xl border border-accent-emerald/30 bg-accent-emerald/5 px-6 py-8 text-center">
            <CheckCircle2 size={40} className="text-accent-emerald" />
            <h1 className="font-display text-2xl text-ink">Order Confirmed</h1>
            <p className="text-sm text-ink-soft">
              Your order <span className="font-medium text-ink">#{order.orderNumber}</span> has been placed
              successfully.
            </p>
            <Button as={Link} to="/products" variant="outline" className="mt-2">
              Continue Shopping
            </Button>
          </div>
        )
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-ink">{order.orderNumber}</h2>
          <p className="text-xs text-ink-soft">
            Placed on{' '}
            {new Date(order.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
        {/* Once delivery is confirmed the order is done — the payment/order status
            badges (and each item's own status below) stop being useful information
            and just clutter a finished order, so they're replaced by the banner
            above instead of shown alongside it. */}
        {!isDelivered && (
          <div className="flex items-center gap-2">
            <Badge tone={PAYMENT_STATUS_TONE[order.paymentStatus] || 'neutral'}>{order.paymentStatus}</Badge>
            <Badge tone={ORDER_STATUS_TONE[order.orderStatus] || 'neutral'}>{order.orderStatus}</Badge>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-soft">Items</h3>
          <div className="rounded-2xl border border-line bg-white px-4 sm:px-6">
            {order.items.map((item, idx) => (
              <div key={`${item.product}-${item.variantId || idx}`} className="border-b border-line py-4 last:border-0">
                <div className="flex gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-paper-muted">
                    <ImageWithFallback src={item.image} alt={item.productName} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-ink">{item.productName}</p>
                    {item.brandName && <p className="text-xs text-ink-soft">{item.brandName}</p>}
                    {Object.entries(item.selectedAttributes || {}).length > 0 && (
                      <p className="text-xs text-ink-soft">
                        {Object.entries(item.selectedAttributes)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' · ')}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-ink-soft">
                      Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                    {!isDelivered && item.itemStatus && (
                      <Badge tone={ITEM_STATUS_TONE[item.itemStatus] || 'neutral'} className="mt-1.5">
                        {item.itemStatus}
                      </Badge>
                    )}
                    <OrderItemReviewAction order={order} item={item} />
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-ink">{formatCurrency(item.subtotal)}</p>
                </div>
              </div>
            ))}
          </div>

          <h3 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-ink-soft">
            Shipping Address
          </h3>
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
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-soft">Price Details</h3>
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

          {canConfirmDelivery && (
            <>
              {confirmError && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{confirmError}</p>
              )}
              <Button onClick={handleConfirmDelivery} disabled={confirmDelivery.isPending} className="mt-4 w-full">
                {confirmDelivery.isPending ? 'Confirming...' : 'Confirm Delivery'}
              </Button>
              <p className="mt-2 text-xs text-ink-soft">
                Only confirm once you&apos;ve actually received everything in this order.
              </p>
            </>
          )}
          {!isDelivered && !allItemsDelivered && order.paymentStatus === 'PAID' && order.orderStatus !== 'CANCELLED' && (
            <p className="mt-4 text-xs text-ink-soft">
              You&apos;ll be able to confirm delivery here once every item has been marked delivered.
            </p>
          )}

          {canCancel && (
            <>
              {cancelError && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{cancelError}</p>
              )}
              <Button
                variant="outline"
                onClick={handleCancel}
                disabled={cancelOrder.isPending}
                className="mt-4 w-full"
              >
                {cancelOrder.isPending ? 'Cancelling...' : 'Cancel Order'}
              </Button>
            </>
          )}
          {paidAndPlaced && (
            <p className="mt-4 text-xs text-ink-soft">
              This order has already been paid, so it can&apos;t be cancelled automatically. Contact support if you
              need help with it.
            </p>
          )}
          {order.orderStatus === 'PAYMENT_REVIEW_REQUIRED' && (
            <p className="mt-4 text-xs text-amber-600">
              Your payment was received. We&apos;re reviewing stock availability for this order and will follow up
              shortly.
            </p>
          )}
          {order.orderStatus === 'CANCELLED' && (
            <p className="mt-4 text-xs text-ink-soft">
              This order was cancelled
              {order.cancelledAt ? ` on ${new Date(order.cancelledAt).toLocaleDateString('en-IN')}` : ''}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
