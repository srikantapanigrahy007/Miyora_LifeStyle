import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useCart, useClearCart } from '../hooks/useCart';
import CartItemRow from '../components/cart/CartItemRow';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import { formatCurrency } from '../utils/formatCurrency';

export default function CartPage() {
  const { data: cart, isLoading, isError, refetch } = useCart();
  const clearCart = useClearCart();

  if (isLoading) return <FullPageSpinner />;
  if (isError) {
    return <ErrorState message="We couldn't load your cart." onRetry={refetch} />;
  }

  const items = cart?.items || [];

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        message="Browse the collection and find something you'll love."
        action={
          <Button as={Link} to="/products">
            Continue Shopping
          </Button>
        }
      />
    );
  }

  const hasUnavailable = items.some((item) => !item.available);

  return (
    <div>
      <h1 className="font-display mb-6 text-2xl text-ink sm:text-3xl">Your Cart</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-line bg-white px-4 sm:px-6">
            {items.map((item) => (
              <CartItemRow key={item._id} item={item} />
            ))}
          </div>
          <button
            type="button"
            onClick={() => clearCart.mutate()}
            disabled={clearCart.isPending}
            className="mt-3 text-xs font-medium text-ink-soft hover:text-red-600 disabled:opacity-50"
          >
            Clear cart
          </button>
        </div>

        <div className="h-fit rounded-2xl border border-line bg-paper-muted/40 p-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg text-ink">Order Summary</h2>
          <div className="mt-4 flex items-center justify-between text-sm text-ink-soft">
            <span>
              Subtotal ({cart.itemCount} item{cart.itemCount === 1 ? '' : 's'})
            </span>
            <span className="font-semibold text-ink">{formatCurrency(cart.subtotal)}</span>
          </div>
          {hasUnavailable ? (
            <Button
              disabled
              className="mt-5 w-full"
              size="lg"
              title="Resolve unavailable items before checking out"
            >
              Proceed to Checkout
            </Button>
          ) : (
            <Button as={Link} to="/checkout" className="mt-5 w-full" size="lg">
              Proceed to Checkout
            </Button>
          )}
          {hasUnavailable && (
            <p className="mt-2 text-center text-xs font-medium text-amber-600">
              Resolve the items above before proceeding to checkout.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
