import { useMemo, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Store, ShieldCheck, Heart } from 'lucide-react';
import { useProduct } from '../hooks/useProducts';
import ProductGallery from '../components/product/ProductGallery';
import VariantSelector from '../components/product/VariantSelector';
import RelatedProducts from '../components/product/RelatedProducts';
import ProductReviewsSection from '../components/review/ProductReviewsSection';
import ReviewSummary from '../components/ai/ReviewSummary';
import PriceTag from '../components/common/PriceTag';
import StarRating from '../components/common/StarRating';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import { FullPageSpinner } from '../components/common/Spinner';
import ErrorState from '../components/common/ErrorState';
import { useAuth } from '../hooks/useAuth';
import { useAddCartItem } from '../hooks/useCart';
import { useAddWishlistProduct, useRemoveWishlistProduct, useIsWishlisted } from '../hooks/useWishlist';

export default function ProductDetailsPage() {
  const { slug } = useParams();
  const { data: product, isLoading, isError, refetch } = useProduct(slug);
  const [selectedAttributes, setSelectedAttributes] = useState({});
  const [justAdded, setJustAdded] = useState(false);
  const [cartError, setCartError] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const addCartItem = useAddCartItem();
  const addWishlist = useAddWishlistProduct();
  const removeWishlist = useRemoveWishlistProduct();
  const isWishlisted = useIsWishlisted(product?._id);

  const hasVariants = product?.variants?.length > 0;

  const selectedVariant = useMemo(() => {
    if (!hasVariants) return null;
    const attributeKeys = Array.from(
      new Set(product.variants.flatMap((v) => Object.keys(v.attributes || {})))
    );
    const isComplete = attributeKeys.every((key) => selectedAttributes[key]);
    if (!isComplete) return null;
    return (
      product.variants.find((v) =>
        attributeKeys.every((key) => v.attributes?.[key] === selectedAttributes[key])
      ) || null
    );
  }, [hasVariants, product, selectedAttributes]);

  if (isLoading) return <FullPageSpinner />;
  if (isError || !product) {
    return (
      <ErrorState
        title="Product not found"
        message="This product may be unavailable or no longer exists."
        onRetry={refetch}
      />
    );
  }

  const displayPrice = selectedVariant?.price ?? product.price;
  const displayStock = hasVariants ? (selectedVariant ? selectedVariant.stock : null) : product.stock;
  const displaySku = hasVariants ? selectedVariant?.sku : product.sku;
  const outOfStock = displayStock !== null && displayStock <= 0;

  function handleSelectAttribute(key, value) {
    setSelectedAttributes((prev) => ({ ...prev, [key]: value }));
  }

  function requireAuth() {
    if (isAuthenticated) return true;
    navigate('/login', { state: { from: location } });
    return false;
  }

  function handleAddToCart() {
    if (!requireAuth()) return;
    setCartError('');
    addCartItem.mutate(
      { productId: product._id, variantId: selectedVariant?._id, quantity: 1 },
      {
        onSuccess: () => {
          setJustAdded(true);
          setTimeout(() => setJustAdded(false), 1800);
        },
        onError: (err) => {
          setCartError(err.response?.data?.message || 'Could not add this item to your cart.');
        },
      }
    );
  }

  function handleToggleWishlist() {
    if (!requireAuth()) return;
    if (isWishlisted) {
      removeWishlist.mutate(product._id);
    } else {
      addWishlist.mutate(product._id);
    }
  }

  const cartDisabled = outOfStock || (hasVariants && !selectedVariant) || addCartItem.isPending;
  const cartLabel =
    hasVariants && !selectedVariant
      ? 'Select options'
      : outOfStock
        ? 'Out of Stock'
        : addCartItem.isPending
          ? 'Adding...'
          : justAdded
            ? 'Added to Cart'
            : 'Add to Cart';

  return (
    <div>
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-xs text-ink-soft">
        <Link to="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        {product.category?.slug && (
          <>
            <Link to={`/category/${product.category.slug}`} className="hover:text-ink">
              {product.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <ProductGallery images={product.images} videos={product.videos} />

        <div className="flex flex-col gap-5">
          <div>
            {product.brand?.slug && (
              <Link
                to={`/brand/${product.brand.slug}`}
                className="text-xs font-medium uppercase tracking-wide text-brand-600 hover:underline"
              >
                {product.brand.name}
              </Link>
            )}
            <h1 className="font-display mt-1 text-2xl text-ink sm:text-3xl">{product.name}</h1>
            <div className="mt-2">
              <StarRating rating={product.rating} reviewCount={product.reviewCount} size={16} />
            </div>
          </div>

          <PriceTag price={displayPrice} compareAtPrice={product.compareAtPrice} discount={product.discount} size="lg" />

          {product.shortDescription && <p className="text-sm text-ink-soft">{product.shortDescription}</p>}

          {hasVariants && (
            <VariantSelector
              variants={product.variants}
              selected={selectedAttributes}
              onSelect={handleSelectAttribute}
            />
          )}

          <div className="flex items-center gap-3">
            {hasVariants && !selectedVariant ? (
              <Badge tone="neutral">Select options to see availability</Badge>
            ) : outOfStock ? (
              <Badge tone="danger">Out of stock</Badge>
            ) : displayStock <= (product.lowStockThreshold ?? 5) ? (
              <Badge tone="warning">Only {displayStock} left</Badge>
            ) : (
              <Badge tone="success">In stock</Badge>
            )}
            {displaySku && <span className="text-xs text-ink-soft">SKU: {displaySku}</span>}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button onClick={handleAddToCart} disabled={cartDisabled} className="w-full sm:w-auto" size="lg">
              {cartLabel}
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={handleToggleWishlist}
              disabled={addWishlist.isPending || removeWishlist.isPending}
              aria-pressed={isWishlisted}
              className="w-full sm:w-auto"
            >
              <Heart size={18} className={isWishlisted ? 'fill-brand-500 text-brand-500' : ''} />
              {isWishlisted ? 'In Wishlist' : 'Add to Wishlist'}
            </Button>
          </div>
          {cartError && <p className="text-sm font-medium text-red-600">{cartError}</p>}

          {product.seller?.name && (
            <div className="flex items-center gap-2 rounded-xl border border-line bg-paper-muted/40 px-4 py-3 text-sm text-ink-soft">
              <Store size={16} className="text-brand-500" />
              Sold by <span className="font-medium text-ink">{product.seller.name}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-ink-soft">
            <ShieldCheck size={14} className="text-accent-emerald" /> Backed by Miyora's quality checks
          </div>

          {product.description && (
            <div>
              <h2 className="mb-2 text-sm font-semibold text-ink">Description</h2>
              <p className="whitespace-pre-line text-sm text-ink-soft">{product.description}</p>
            </div>
          )}

          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <div>
              <h2 className="mb-2 text-sm font-semibold text-ink">Details</h2>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {Object.entries(product.attributes).map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="capitalize text-ink-soft">{key}</dt>
                    <dd className="text-ink">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {product.specifications?.length > 0 && (
            <div>
              <h2 className="mb-2 text-sm font-semibold text-ink">Specifications</h2>
              <dl className="divide-y divide-line rounded-xl border border-line">
                {product.specifications.map((spec) => (
                  <div key={spec.key} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                    <dt className="text-ink-soft">{spec.key}</dt>
                    <dd className="text-right text-ink">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      <ReviewSummary product={product} />
      <ProductReviewsSection product={product} />

      <RelatedProducts categoryId={product.category?._id} excludeProductId={product._id} />
    </div>
  );
}
