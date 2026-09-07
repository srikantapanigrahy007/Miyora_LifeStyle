import { useState } from 'react';
import { PenLine } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useProductReviews, useReviewEligibility, useCreateReview, useUpdateReview } from '../../hooks/useReviews';
import RatingSummary from './RatingSummary';
import ReviewForm from './ReviewForm';
import ReviewList from './ReviewList';
import Button from '../common/Button';

// Owns the one paginated/sorted/filtered review fetch for this product and shares
// its `summary` with RatingSummary — GET /products/:id/reviews always returns the
// product-wide summary regardless of page/sort/filter, so a second dedicated
// summary-only fetch would just be a duplicate network call for the same data.
export default function ProductReviewsSection({ product }) {
  const { isAuthenticated } = useAuth();
  const [ratingFilter, setRatingFilter] = useState(undefined);
  const [sort, setSort] = useState('newest');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [formMode, setFormMode] = useState(null); // null | 'create' | the review object being edited
  const [justSubmitted, setJustSubmitted] = useState(false);

  const params = {
    page,
    limit: 10,
    sort,
    rating: ratingFilter || undefined,
    verified: verifiedOnly ? 'true' : undefined,
  };
  const { data, isLoading, isError, refetch } = useProductReviews(product._id, params);
  // Entirely backend-determined — see server's review.service.js#getReviewEligibility.
  // No client-side guessing about purchase history happens here at all.
  const { data: eligibility } = useReviewEligibility(product._id);

  const createReview = useCreateReview();
  const updateReview = useUpdateReview();
  const isEditing = formMode && formMode !== 'create';
  const activeMutation = isEditing ? updateReview : createReview;

  function resetToFirstPage() {
    setPage(1);
  }

  function handleSortChange(value) {
    setSort(value);
    resetToFirstPage();
  }

  function handleVerifiedChange(checked) {
    setVerifiedOnly(checked);
    resetToFirstPage();
  }

  function handleRatingChange(value) {
    setRatingFilter(value);
    resetToFirstPage();
  }

  function handleSubmit(payload) {
    const variables = isEditing
      ? { id: formMode._id, productId: product._id, ...payload }
      : { productId: product._id, ...payload };

    activeMutation.mutate(variables, {
      onSuccess: () => {
        setJustSubmitted(true);
        setTimeout(() => {
          setFormMode(null);
          setJustSubmitted(false);
        }, 1200);
      },
    });
  }

  return (
    <section className="mt-16 border-t border-line pt-10">
      <h2 className="font-display mb-6 text-2xl text-ink">Ratings & Reviews</h2>

      <RatingSummary
        averageRating={data?.summary?.averageRating ?? product.rating ?? 0}
        reviewCount={data?.summary?.reviewCount ?? product.reviewCount ?? 0}
        ratingDistribution={data?.summary?.ratingDistribution}
        activeRating={ratingFilter}
        onSelectRating={handleRatingChange}
      />

      <div className="mt-6">
        {!formMode && isAuthenticated && eligibility?.alreadyReviewed && (
          <Button variant="outline" onClick={() => setFormMode(eligibility.review)}>
            <PenLine size={15} /> Edit Your Review
          </Button>
        )}
        {!formMode && isAuthenticated && eligibility?.canReview && (
          <Button variant="outline" onClick={() => setFormMode('create')}>
            <PenLine size={15} /> Write a Review
          </Button>
        )}

        {formMode && (
          <div className="mt-4">
            <ReviewForm
              initialValues={isEditing ? formMode : null}
              onSubmit={handleSubmit}
              onCancel={() => setFormMode(null)}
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

      <div className="mt-8">
        <ReviewList
          productId={product._id}
          data={data}
          isLoading={isLoading}
          isError={isError}
          refetch={refetch}
          sort={sort}
          onSortChange={handleSortChange}
          verifiedOnly={verifiedOnly}
          onVerifiedChange={handleVerifiedChange}
          ratingFilter={ratingFilter}
          onRatingFilterChange={handleRatingChange}
          onPageChange={setPage}
          onEditReview={(review) => setFormMode(review)}
        />
      </div>
    </section>
  );
}
