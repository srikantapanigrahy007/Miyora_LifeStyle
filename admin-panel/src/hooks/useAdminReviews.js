import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminReviewsService from '../services/adminReviews.service';
import { queryKeys } from '../constants/queryKeys';

export function useAdminReviews(params) {
  return useQuery({
    queryKey: queryKeys.adminReviews(params),
    queryFn: () => adminReviewsService.getAdminReviews(params),
    placeholderData: (prev) => prev,
  });
}

// Approve/unapprove change which reviews count toward a product's rating — refetch
// the review list itself, not any product-detail cache (this app has no product
// detail view of its own that shows a customer-facing rating).
function useReviewMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    },
  });
}

export function useApproveReview() {
  return useReviewMutation(adminReviewsService.approveReview);
}

export function useUnapproveReview() {
  return useReviewMutation(adminReviewsService.unapproveReview);
}

export function useDeleteReview() {
  return useReviewMutation(adminReviewsService.deleteReview);
}
