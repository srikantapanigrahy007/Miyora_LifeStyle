import { useState } from 'react';
import { PenLine } from 'lucide-react';
import { useReviewEligibility, useCreateReview, useUpdateReview } from '../../hooks/useReviews';
import ReviewForm from '../review/ReviewForm';
import Button from '../common/Button';

// Eligibility is asked of the backend per line item (same call ProductReviewsSection
// uses) — nothing here decides on its own whether a review is allowed.
export default function OrderItemReviewAction({ order, item }) {
  const [open, setOpen] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const { data: eligibility, isLoading } = useReviewEligibility(item.product);
  const createReview = useCreateReview();
  const updateReview = useUpdateReview();

  // A non-PAID order can never be review-eligible (see server's
  // findEligibleOrderForReview) — skip rendering anything rather than show a
  // control that would only ever be rejected.
  if (order.paymentStatus !== 'PAID' || isLoading || !eligibility) return null;
  if (!eligibility.canReview && !eligibility.alreadyReviewed) return null;

  const isEditing = eligibility.alreadyReviewed;
  const activeMutation = isEditing ? updateReview : createReview;

  function handleSubmit(payload) {
    const variables = isEditing
      ? { id: eligibility.review._id, productId: item.product, ...payload }
      : { productId: item.product, orderId: order._id, ...payload };

    activeMutation.mutate(variables, {
      onSuccess: () => {
        setJustSubmitted(true);
        setTimeout(() => {
          setOpen(false);
          setJustSubmitted(false);
        }, 1200);
      },
    });
  }

  return (
    <div className="mt-2">
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen((v) => !v)}>
        <PenLine size={13} /> {isEditing ? 'Edit Review' : 'Write a Review'}
      </Button>
      {open && (
        <div className="mt-3 max-w-md">
          <ReviewForm
            initialValues={isEditing ? eligibility.review : null}
            onSubmit={handleSubmit}
            onCancel={() => setOpen(false)}
            submitting={activeMutation.isPending}
            error={
              activeMutation.isError
                ? activeMutation.error?.response?.data?.message || 'Something went wrong. Please try again.'
                : ''
            }
            success={justSubmitted ? (isEditing ? 'Review updated!' : 'Review submitted!') : ''}
          />
        </div>
      )}
    </div>
  );
}
