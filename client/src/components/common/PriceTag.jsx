import { formatCurrency } from '../../utils/formatCurrency';
import { cn } from '../../utils/cn';

export default function PriceTag({ price, compareAtPrice, discount, size = 'md', className }) {
  const showCompare = compareAtPrice && compareAtPrice > price;
  const priceClass = size === 'lg' ? 'text-2xl' : 'text-base';

  return (
    <div className={cn('flex flex-wrap items-baseline gap-2', className)}>
      <span className={cn('font-semibold text-ink', priceClass)}>{formatCurrency(price)}</span>
      {showCompare && (
        <span className="text-sm text-ink-soft/70 line-through">{formatCurrency(compareAtPrice)}</span>
      )}
      {Boolean(discount) && discount > 0 && (
        <span className="text-sm font-semibold text-accent-emerald">{discount}% off</span>
      )}
    </div>
  );
}
