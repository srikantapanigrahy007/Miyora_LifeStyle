import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Pencil, Trash2 } from 'lucide-react';
import { useMyReviews, useUpdateReview, useDeleteReview } from '../../hooks/useReviews';
import ReviewForm from '../review/ReviewForm';
import ConfirmDialog from '../common/ConfirmDialog';
import Badge from '../common/Badge';
import Spinner from '../common/Spinner';
import ImageWithFallback from '../common/ImageWithFallback';

// Lightweight by design (Phase 8B §12) — a flat list of the customer's own reviews
// with edit/delete, not a separate dashboard/page. Renders nothing at all when the
// customer has no reviews, so it never adds empty clutter to the account page.
export default function MyReviewsSection() {
  const { data, isLoading } = useMyReviews({ limit: 20 });
  const updateReview = useUpdateReview();
  const deleteReview = useDeleteReview();
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  if (isLoading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    );
  }
  if (!data || data.reviews.length === 0) return null;

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteReview.mutate(
      { id: deleteTarget._id, productId: deleteTarget.product?._id },
      { onSuccess: () => setDeleteTarget(null) }
    );
  }

  function handleUpdate(payload) {
    if (!editTarget) return;
    updateReview.mutate(
      { id: editTarget._id, productId: editTarget.product?._id, ...payload },
      { onSuccess: () => setEditTarget(null) }
    );
  }

  return (
    <div>
      <h2 className="font-display mb-3 text-lg text-ink">My Reviews</h2>
      <div className="flex flex-col gap-3">
        {data.reviews.map((review) => (
          <div key={review._id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-paper-muted">
                  <ImageWithFallback src={review.product?.image} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0">
                  {review.product?.slug ? (
                    <Link
                      to={`/products/${review.product.slug}`}
                      className="line-clamp-1 text-sm font-medium text-ink hover:text-brand-600"
                    >
                      {review.product?.name}
                    </Link>
                  ) : (
                    <p className="line-clamp-1 text-sm font-medium text-ink">{review.product?.name || 'Product'}</p>
                  )}
                  <div className="mt-1 flex items-center gap-0.5" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, i) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <Star key={i} size={12} className={i < review.rating ? 'fill-brand-500 text-brand-500' : 'fill-line text-line'} />
                    ))}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <span>
                      {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <Badge tone={review.isApproved ? 'success' : 'warning'}>
                      {review.isApproved ? 'Published' : 'Hidden by moderator'}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditTarget(editTarget?._id === review._id ? null : review)}
                  aria-label="Edit review"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-paper-muted hover:text-ink"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(review)}
                  aria-label="Delete review"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {editTarget?._id === review._id && (
              <div className="mt-4">
                <ReviewForm
                  initialValues={editTarget}
                  onSubmit={handleUpdate}
                  onCancel={() => setEditTarget(null)}
                  submitting={updateReview.isPending}
                  error={
                    updateReview.isError
                      ? updateReview.error?.response?.data?.message || 'Could not update review.'
                      : ''
                  }
                />
              </div>
            )}
          </div>
        ))}
      </div>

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
