import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useUpdateCartItem, useRemoveCartItem } from '../../hooks/useCart';
import ImageWithFallback from '../common/ImageWithFallback';
import { formatCurrency } from '../../utils/formatCurrency';

export default function CartItemRow({ item }) {
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();

  const attributeEntries = Object.entries(item.selectedAttributes || {});
  const errorMessage = updateItem.error?.response?.data?.message;

  function handleQuantityChange(nextQuantity) {
    if (nextQuantity < 1) return;
    updateItem.mutate({ itemId: item._id, quantity: nextQuantity });
  }

  const image = (
    <ImageWithFallback src={item.image} alt={item.name} className="h-full w-full object-cover" />
  );

  return (
    <div className="flex gap-4 border-b border-line py-4 last:border-0">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-paper-muted sm:h-24 sm:w-24">
        {item.slug ? <Link to={`/products/${item.slug}`}>{image}</Link> : image}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {item.slug ? (
              <Link
                to={`/products/${item.slug}`}
                className="line-clamp-2 text-sm font-medium text-ink hover:text-brand-600"
              >
                {item.name}
              </Link>
            ) : (
              <p className="line-clamp-2 text-sm font-medium text-ink">{item.name}</p>
            )}
            {item.brandName && <p className="text-xs text-ink-soft">{item.brandName}</p>}
            {attributeEntries.length > 0 && (
              <p className="text-xs text-ink-soft">
                {attributeEntries.map(([k, v]) => `${k}: ${v}`).join(' · ')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeItem.mutate(item._id)}
            disabled={removeItem.isPending}
            aria-label={`Remove ${item.name} from cart`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-paper-muted hover:text-red-600 disabled:opacity-50"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {!item.available && item.unavailableReason && (
          <p className="text-xs font-medium text-red-600">{item.unavailableReason}</p>
        )}
        {errorMessage && <p className="text-xs font-medium text-red-600">{errorMessage}</p>}

        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-full border border-line">
            <button
              type="button"
              onClick={() => handleQuantityChange(item.quantity - 1)}
              disabled={item.quantity <= 1 || updateItem.isPending}
              aria-label="Decrease quantity"
              className="flex h-9 w-9 items-center justify-center text-ink disabled:opacity-30"
            >
              <Minus size={14} />
            </button>
            <span className="w-6 text-center text-sm tabular-nums">{item.quantity}</span>
            <button
              type="button"
              onClick={() => handleQuantityChange(item.quantity + 1)}
              disabled={item.quantity >= item.availableStock || updateItem.isPending}
              aria-label="Increase quantity"
              className="flex h-9 w-9 items-center justify-center text-ink disabled:opacity-30"
            >
              <Plus size={14} />
            </button>
          </div>
          <div className="text-right">
            <p className="text-xs text-ink-soft">{formatCurrency(item.price)} each</p>
            <p className="text-sm font-semibold text-ink">{formatCurrency(item.subtotal)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
