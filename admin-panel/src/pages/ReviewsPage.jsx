import { useState } from 'react';
import { Search, Star, ShieldCheck, Flag } from 'lucide-react';
import { useAdminReviews, useApproveReview, useUnapproveReview, useDeleteReview } from '../hooks/useAdminReviews';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/admin/ConfirmDialog';
import Modal from '../components/admin/Modal';
import ErrorState from '../components/common/ErrorState';
import { FullPageSpinner } from '../components/common/Spinner';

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

function ReviewDetailModal({ review, onClose }) {
  return (
    <Modal open={Boolean(review)} title="Review Details" onClose={onClose}>
      {review && (
        <div className="flex flex-col gap-4">
          <div>
            <p className="font-display text-lg text-ink">{review.product?.name}</p>
            <p className="text-xs text-ink-soft">by {review.user?.name} ({review.user?.email})</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Stars rating={review.rating} />
            {review.isVerifiedPurchase && (
              <Badge tone="success" className="flex items-center gap-1">
                <ShieldCheck size={11} /> Verified Purchase
              </Badge>
            )}
            <Badge tone={review.isApproved ? 'success' : 'neutral'}>{review.isApproved ? 'Approved' : 'Unapproved'}</Badge>
            {review.isReported && (
              <Badge tone="danger" className="flex items-center gap-1">
                <Flag size={11} /> Reported ({review.reportCount})
              </Badge>
            )}
          </div>
          <div className="rounded-xl border border-line bg-paper-muted/40 p-4">
            <p className="text-sm font-semibold text-ink">{review.title}</p>
            <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{review.comment}</p>
          </div>
          <p className="text-xs text-ink-soft">
            Submitted{' '}
            {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            {' · '}
            {review.helpfulCount} found this helpful
          </p>
        </div>
      )}
    </Modal>
  );
}

export default function ReviewsPage() {
  const [search, setSearch] = useState('');
  const [rating, setRating] = useState('');
  const [isApproved, setIsApproved] = useState('');
  const [isReported, setIsReported] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const params = {
    page,
    limit: 20,
    search: search || undefined,
    rating: rating || undefined,
    isApproved: isApproved || undefined,
    isReported: isReported || undefined,
    sort,
  };
  const { data, isLoading, isError, refetch } = useAdminReviews(params);
  const approveReview = useApproveReview();
  const unapproveReview = useUnapproveReview();
  const deleteReview = useDeleteReview();

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  function withReset(setter) {
    return (value) => {
      setter(value);
      setPage(1);
    };
  }

  function confirmDelete() {
    deleteReview.mutate(deleteTarget._id, { onSuccess: () => setDeleteTarget(null) });
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-ink">Reviews</h1>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/60" />
          <input
            value={search}
            onChange={handleSearchChange}
            placeholder="Search title or comment"
            className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-400 focus:outline-none"
          />
        </div>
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
          value={isApproved}
          onChange={(e) => withReset(setIsApproved)(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">All statuses</option>
          <option value="true">Approved</option>
          <option value="false">Unapproved</option>
        </select>
        <select
          value={isReported}
          onChange={(e) => withReset(setIsReported)(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">All reports</option>
          <option value="true">Reported</option>
          <option value="false">Not reported</option>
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
          <option value="mostHelpful">Most helpful</option>
          <option value="mostReported">Most reported</option>
        </select>
      </div>

      {isLoading ? (
        <FullPageSpinner />
      ) : isError ? (
        <ErrorState message="We couldn't load reviews." onRetry={refetch} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Rating</th>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.reviews.map((review) => (
                  <tr key={review._id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 text-ink">
                      <span className="line-clamp-1 max-w-[160px]">{review.product?.name}</span>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      <span className="line-clamp-1 max-w-[140px]">{review.user?.name}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Stars rating={review.rating} />
                    </td>
                    <td className="px-4 py-3 text-ink">
                      <span className="line-clamp-1 max-w-[180px]">{review.title}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={review.isApproved ? 'success' : 'neutral'}>
                          {review.isApproved ? 'Approved' : 'Unapproved'}
                        </Badge>
                        {review.isReported && <Badge tone="danger">Reported</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewTarget(review)}
                          className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-ink hover:text-ink"
                        >
                          View
                        </button>
                        {review.isApproved ? (
                          <button
                            type="button"
                            onClick={() => unapproveReview.mutate(review._id)}
                            disabled={unapproveReview.isPending}
                            className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-amber-300 hover:text-amber-700 disabled:opacity-50"
                          >
                            Unapprove
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => approveReview.mutate(review._id)}
                            disabled={approveReview.isPending}
                            className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(review)}
                          className="min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {data.reviews.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-ink-soft">
                      No reviews match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        </>
      )}

      <ReviewDetailModal review={viewTarget} onClose={() => setViewTarget(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this review?"
        message="This permanently removes the review and recalculates the product's rating. This can't be undone."
        confirmLabel="Delete"
        loading={deleteReview.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
