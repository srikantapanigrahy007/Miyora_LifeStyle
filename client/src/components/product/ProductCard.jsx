import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback';
import PriceTag from '../common/PriceTag';
import StarRating from '../common/StarRating';
import Badge from '../common/Badge';
import { useAuth } from '../../hooks/useAuth';
import { useAddWishlistProduct, useRemoveWishlistProduct, useIsWishlisted } from '../../hooks/useWishlist';
import { cn } from '../../utils/cn';

export default function ProductCard({ product }) {
  const image = product.images?.[0]?.url;
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= (product.lowStockThreshold ?? 5);

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isWishlisted = useIsWishlisted(product._id);
  const addWishlist = useAddWishlistProduct();
  const removeWishlist = useRemoveWishlistProduct();
  const wishlistPending = addWishlist.isPending || removeWishlist.isPending;

  function handleWishlistClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (isWishlisted) {
      removeWishlist.mutate(product._id);
    } else {
      addWishlist.mutate(product._id);
    }
  }

  return (
    <div className="group relative flex flex-col">
      <Link to={`/products/${product.slug}`} className="flex flex-col">
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-paper-muted">
          <ImageWithFallback
            src={image}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          {Boolean(product.discount) && product.discount > 0 && (
            <Badge tone="brand" className="absolute left-3 top-3">
              {product.discount}% OFF
            </Badge>
          )}
          {outOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/40">
              <Badge tone="neutral" className="bg-white/90">
                Out of stock
              </Badge>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-1 flex-col gap-1">
          {product.brand?.name && (
            <span className="text-xs font-medium uppercase tracking-wide text-ink-soft/70">
              {product.brand.name}
            </span>
          )}
          <h3 className="line-clamp-2 text-sm font-medium text-ink group-hover:text-brand-600">
            {product.name}
          </h3>
          <StarRating rating={product.rating} reviewCount={product.reviewCount} />
          <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} className="mt-1" />
          {lowStock && <span className="text-xs font-medium text-amber-600">Only {product.stock} left</span>}
        </div>
      </Link>

      <button
        type="button"
        onClick={handleWishlistClick}
        disabled={wishlistPending}
        aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={isWishlisted}
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white disabled:opacity-60"
      >
        <Heart size={15} className={cn(isWishlisted && 'fill-brand-500 text-brand-500')} />
      </button>
    </div>
  );
}
