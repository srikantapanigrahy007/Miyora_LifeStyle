import { useState } from 'react';
import { Star, ShieldCheck } from 'lucide-react';
import { useSellerReviews } from '../hooks/useSellerReviews';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';
import ImageWithFallback from '../components/common/ImageWithFallback';

function Stars({ rating }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <Star key={i} size={13} className={i < rating ? 'fill-brand-500 text-brand-500' : 'fill-line text-line'} />
      ))}
    </div>
  );
}

// Read-only by design (Phase 8B §13) — sellers can see feedback on their own
// products but have no approve/unapprove/delete controls; those routes simply
// don't exist for this role on the backend (see server/src/routes/seller.routes.js).
export default function ReviewsPage() {
  const [rating, setRating] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const params = { page, limit: 20, rating: rating || undefined, sort };
  const { data, isLoading, isError, refetch } = useSellerReviews(params);

  function withReset(setter) {
    return (value) => {
      setter(value);
      setPage(1);
    };
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-ink">Reviews</h1>
      <p className="text-xs text-ink-soft">Feedback from customers on your products.</p>

      <div className="flex flex-wrap gap-3">
        <select
          value={rating}
          onChange={(e) => withReset(setRating)(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={r}>
              {r} star
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => withReset(setSort)(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="highest">Highest rating</option>
          <option value="lowest">Lowest rating</option>
        </select>
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load reviews." onRetry={refetch} />
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {data.reviews.map((review) => (
              <div key={review._id} className="rounded-2xl border border-line bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-paper-muted">
                    <ImageWithFallback src={review.product?.image} alt="" className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="line-clamp-1 text-sm font-medium text-ink">{review.product?.name}</p>
                      <span className="shrink-0 text-xs text-ink-soft">
                        {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Stars rating={review.rating} />
                      {review.isVerifiedPurchase && (
                        <Badge tone="success" className="flex items-center gap-1">
                          <ShieldCheck size={11} /> Verified Purchase
                        </Badge>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-semibold text-ink">{review.title}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-ink-soft">{review.comment}</p>
                    <p className="mt-2 text-xs text-ink-soft">by {review.user?.name || 'Miyora shopper'}</p>
                  </div>
                </div>
              </div>
            ))}
            {data.reviews.length === 0 && (
              <div className="rounded-2xl border border-dashed border-line bg-paper-muted/40 px-4 py-10 text-center text-sm text-ink-soft">
                No reviews yet for your products.
              </div>
            )}
          </div>

          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
