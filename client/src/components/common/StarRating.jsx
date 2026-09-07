import { Star } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function StarRating({ rating = 0, reviewCount, size = 14, className }) {
  const rounded = Math.round(rating * 2) / 2;

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <div className="flex items-center">
        {Array.from({ length: 5 }).map((_, i) => {
          const filled = i + 1 <= rounded;
          return (
            <Star
              // eslint-disable-next-line react/no-array-index-key
              key={i}
              size={size}
              className={filled ? 'fill-brand-500 text-brand-500' : 'fill-line text-line'}
            />
          );
        })}
      </div>
      {typeof reviewCount === 'number' && (
        <span className="text-xs text-ink-soft">
          {rating > 0 ? rating.toFixed(1) : 'No ratings'}
          {reviewCount > 0 ? ` (${reviewCount})` : ''}
        </span>
      )}
    </div>
  );
}
