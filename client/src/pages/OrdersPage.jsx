import { Link } from 'react-router-dom';
import { PackageSearch } from 'lucide-react';
import { useOrders } from '../hooks/useOrders';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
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
// A seller updating their item never moves the order-level status above — this is
// what actually shows that progress on the list, not just the order detail page.
const ITEM_STATUS_TONE = { PLACED: 'neutral', PACKED: 'brand', SHIPPED: 'brand', DELIVERED: 'success' };

export default function OrdersPage() {
  const { data, isLoading, isError, refetch } = useOrders();

  if (isLoading) return <FullPageSpinner />;
  if (isError) return <ErrorState message="We couldn't load your orders." onRetry={refetch} />;

  const orders = data?.orders || [];

  return (
    <div>
      <h1 className="font-display mb-6 text-2xl text-ink sm:text-3xl">My Orders</h1>

      {orders.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No orders yet"
          message="When you place an order, it will show up here."
          action={
            <Button as={Link} to="/products">
              Continue Shopping
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <Link
              key={order._id}
              to={`/orders/${order._id}`}
              className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 transition hover:border-ink/30 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-ink">{order.orderNumber}</p>
                <p className="text-xs text-ink-soft">
                  {new Date(order.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  {' · '}
                  {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {/* Once delivery is confirmed, the payment/item/order status badges
                    stop being useful — a single "Delivered" badge replaces all of
                    them instead of listing out a now-irrelevant history. */}
                {order.deliveryConfirmedAt ? (
                  <Badge tone="success">Delivered</Badge>
                ) : (
                  <>
                    <Badge tone={PAYMENT_STATUS_TONE[order.paymentStatus] || 'neutral'}>{order.paymentStatus}</Badge>
                    {(order.itemStatuses || [])
                      .filter((s) => s !== order.orderStatus)
                      .map((s) => (
                        <Badge key={s} tone={ITEM_STATUS_TONE[s] || 'neutral'}>{s}</Badge>
                      ))}
                    <Badge tone={ORDER_STATUS_TONE[order.orderStatus] || 'neutral'}>{order.orderStatus}</Badge>
                  </>
                )}
                <span className="ml-2 text-sm font-semibold text-ink">{formatCurrency(order.totalAmount)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
