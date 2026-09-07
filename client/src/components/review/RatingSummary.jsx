import { Star } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function RatingSummary({ averageRating = 0, reviewCount = 0, ratingDistribution, activeRating, onSelectRating }) {
  const distribution = ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const maxCount = Math.max(1, ...[1, 2, 3, 4, 5].map((r) => distribution[r] || 0));

  return (
    <div className="grid grid-cols-1 gap-6 rounded-2xl border border-line bg-white p-6 sm:grid-cols-[auto_1fr] sm:gap-10">
      <div className="flex flex-col items-center justify-center gap-1 sm:items-start">
        <p className="font-display text-4xl text-ink">
          {averageRating > 0 ? averageRating.toFixed(1) : '0.0'} <span className="text-lg text-ink-soft">/ 5</span>
        </p>
        <div className="flex items-center gap-0.5" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <Star key={i} size={16} className={i + 1 <= Math.round(averageRating) ? 'fill-brand-500 text-brand-500' : 'fill-line text-line'} />
          ))}
        </div>
        <p className="text-xs text-ink-soft">
          {reviewCount} review{reviewCount === 1 ? '' : 's'}
        </p>
      </div>

      <div className="flex flex-col gap-1.5" role="group" aria-label="Filter reviews by star rating">
        {[5, 4, 3, 2, 1].map((r) => {
          const count = distribution[r] || 0;
          const pct = maxCount > 0 ? Math.round((count / maxCount) * 100) : 0;
          const isActive = activeRating === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => onSelectRating?.(isActive ? undefined : r)}
              className={cn(
                'flex items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs transition hover:bg-paper-muted',
                isActive && 'bg-paper-muted'
              )}
              aria-pressed={isActive}
              aria-label={`Filter by ${r} star reviews, ${count} review${count === 1 ? '' : 's'}`}
            >
              <span className="flex w-8 shrink-0 items-center gap-0.5 text-ink-soft">
                {r} <Star size={11} className="fill-line text-line" />
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper-muted">
                <span className="block h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
              </span>
              <span className="w-8 shrink-0 text-right text-ink-soft">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
