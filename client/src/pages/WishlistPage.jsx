import { Link, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useWishlist, useClearWishlist } from '../hooks/useWishlist';
import { useAddCartItem } from '../hooks/useCart';
import ProductCard from '../components/product/ProductCard';
import { ProductGridSkeleton } from '../components/common/Skeleton';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';

function WishlistGridItem({ product }) {
  const navigate = useNavigate();
  const addCartItem = useAddCartItem();
  const hasVariants = product.variants?.length > 0;
  const outOfStock = product.stock <= 0;

  function handleAddToCart() {
    if (hasVariants) {
      navigate(`/products/${product.slug}`);
      return;
    }
    addCartItem.mutate({ productId: product._id, quantity: 1 });
  }

  const label = outOfStock
    ? 'Out of Stock'
    : hasVariants
      ? 'Select Options'
      : addCartItem.isPending
        ? 'Adding...'
        : addCartItem.isSuccess
          ? 'Added to Cart'
          : 'Add to Cart';

  return (
    <div className="flex flex-col gap-2">
      <ProductCard product={product} />
      <Button
        variant="outline"
        size="sm"
        onClick={handleAddToCart}
        disabled={outOfStock || addCartItem.isPending}
      >
        {label}
      </Button>
    </div>
  );
}

export default function WishlistPage() {
  const { data: products, isLoading, isError, refetch } = useWishlist();
  const clearWishlist = useClearWishlist();

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl text-ink sm:text-3xl">Your Wishlist</h1>
        {products?.length > 0 && (
          <button
            type="button"
            onClick={() => clearWishlist.mutate()}
            disabled={clearWishlist.isPending}
            className="text-xs font-medium text-ink-soft hover:text-red-600 disabled:opacity-50"
          >
            Clear all
          </button>
        )}
      </div>

      {isLoading ? (
        <ProductGridSkeleton />
      ) : isError ? (
        <ErrorState message="We couldn't load your wishlist." onRetry={refetch} />
      ) : !products || products.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is waiting for something you love."
          action={
            <Button as={Link} to="/products">
              Continue Shopping
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <WishlistGridItem key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
