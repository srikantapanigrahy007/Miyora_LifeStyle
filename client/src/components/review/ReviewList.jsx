import { useState } from 'react';
import { MessageSquareText } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useMarkReviewHelpful, useReportReview, useDeleteReview } from '../../hooks/useReviews';
import ReviewCard from './ReviewCard';
import ReportReviewModal from './ReportReviewModal';
import ConfirmDialog from '../common/ConfirmDialog';
import Pagination from '../common/Pagination';
import EmptyState from '../common/EmptyState';
import ErrorState from '../common/ErrorState';
import Skeleton from '../common/Skeleton';
import { hasMarkedHelpful, rememberMarkedHelpful, hasReported, rememberReported } from '../../utils/reviewInteractions';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'highest', label: 'Highest rating' },
  { value: 'lowest', label: 'Lowest rating' },
  { value: 'helpful', label: 'Most helpful' },
];

// Purely presentational plus the interaction mutations (helpful/report/delete) —
// the actual paginated/sorted/filtered fetch lives in the parent (ProductReviewsSection)
// so its response can be shared with RatingSummary instead of being fetched twice.
export default function ReviewList({
  productId,
  data,
  isLoading,
  isError,
  refetch,
  sort,
  onSortChange,
  verifiedOnly,
  onVerifiedChange,
  ratingFilter,
  onRatingFilterChange,
  onPageChange,
  onEditReview,
}) {
  const { user } = useAuth();
  const [reportTarget, setReportTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const markHelpful = useMarkReviewHelpful();
  const reportReview = useReportReview();
  const deleteReview = useDeleteReview();

  function handleHelpful(review) {
    if (hasMarkedHelpful(review._id) || markHelpful.isPending) return;
    markHelpful.mutate(
      { id: review._id, productId },
      { onSuccess: () => rememberMarkedHelpful(review._id) }
    );
  }

  function handleReportSubmit(reason) {
    if (!reportTarget) return;
    reportReview.mutate(
      { id: reportTarget._id, productId, reason },
      { onSuccess: () => rememberReported(reportTarget._id) }
    );
  }

  function closeReportModal() {
    setReportTarget(null);
    reportReview.reset();
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteReview.mutate({ id: deleteTarget._id, productId }, { onSuccess: () => setDeleteTarget(null) });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={ratingFilter || ''}
          onChange={(e) => onRatingFilterChange(e.target.value ? Number(e.target.value) : undefined)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
          aria-label="Filter by rating"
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
          onChange={(e) => onSortChange(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
          aria-label="Sort reviews"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => onVerifiedChange(e.target.checked)}
            className="h-4 w-4 accent-brand-500"
          />
          Verified purchases only
        </label>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message="We couldn't load reviews for this product." onRetry={refetch} />
      ) : data.reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title="No reviews yet"
          message="Be the first to share your thoughts on this product."
        />
      ) : (
        <>
          <div className="rounded-2xl border border-line bg-white px-5">
            {data.reviews.map((review) => (
              <ReviewCard
                key={review._id}
                review={review}
                isOwn={Boolean(user && review.user?._id === user.id)}
                onEdit={() => onEditReview(review)}
                onDelete={() => setDeleteTarget(review)}
                onHelpful={() => handleHelpful(review)}
                onReport={() => setReportTarget(review)}
                helpfulPending={markHelpful.isPending && markHelpful.variables?.id === review._id}
                alreadyHelpful={hasMarkedHelpful(review._id)}
                alreadyReported={hasReported(review._id)}
              />
            ))}
          </div>
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={onPageChange} />
        </>
      )}

      <ReportReviewModal
        open={Boolean(reportTarget)}
        onClose={closeReportModal}
        onSubmit={handleReportSubmit}
        submitting={reportReview.isPending}
        error={reportReview.isError ? reportReview.error?.response?.data?.message || 'Could not submit report.' : ''}
        success={reportReview.isSuccess ? 'Thanks — this review has been reported for our team to look at.' : ''}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this review?"
        message="This can't be undone."
        confirmLabel="Delete"
        loading={deleteReview.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
