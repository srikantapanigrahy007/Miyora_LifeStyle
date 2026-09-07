import { Star, ThumbsUp, Flag, ShieldCheck, Pencil, Trash2 } from 'lucide-react';
import Badge from '../common/Badge';
import { cn } from '../../utils/cn';

function ReviewStars({ rating }) {
  return (
    <div className="flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <Star key={i} size={13} className={i < rating ? 'fill-brand-500 text-brand-500' : 'fill-line text-line'} />
      ))}
    </div>
  );
}

// Only ever renders fields the backend already scoped to safe public data
// (review.user is {_id, name, avatar} — see review.service.js#serializeReviewer on
// the server, never email/phone/anything else).
export default function ReviewCard({
  review,
  isOwn,
  onEdit,
  onDelete,
  onHelpful,
  onReport,
  helpfulPending,
  alreadyHelpful,
  alreadyReported,
}) {
  const date = new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="border-b border-line py-6 last:border-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ReviewStars rating={review.rating} />
            {review.isVerifiedPurchase && (
              <Badge tone="success" className="flex items-center gap-1">
                <ShieldCheck size={11} /> Verified Purchase
              </Badge>
            )}
          </div>
          <h3 className="mt-1.5 text-sm font-semibold text-ink">{review.title}</h3>
        </div>
        {isOwn && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              aria-label="Edit your review"
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-paper-muted hover:text-ink"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete your review"
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>

      <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{review.comment}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
        <span className="font-medium text-ink">{review.user?.name || 'Miyora shopper'}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={review.createdAt}>{date}</time>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onHelpful}
          disabled={helpfulPending || alreadyHelpful}
          aria-pressed={alreadyHelpful}
          className={cn(
            'flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft transition hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-70',
            alreadyHelpful && 'border-brand-300 bg-brand-50 text-brand-600'
          )}
        >
          <ThumbsUp size={13} />
          {alreadyHelpful ? 'Marked helpful' : 'Helpful'}
          {review.helpfulCount > 0 ? ` (${review.helpfulCount})` : ''}
        </button>
        {!isOwn && (
          <button
            type="button"
            onClick={onReport}
            disabled={alreadyReported}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-ink-soft transition hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Flag size={13} />
            {alreadyReported ? 'Reported' : 'Report'}
          </button>
        )}
      </div>
    </div>
  );
}
