import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as reviewService from '../services/review.service';
import { queryKeys } from '../constants/queryKeys';
import { useAuth } from './useAuth';

export function useProductReviews(productId, params = {}) {
  return useQuery({
    queryKey: queryKeys.productReviews(productId, params),
    queryFn: () => reviewService.getProductReviews(productId, params),
    enabled: Boolean(productId),
    placeholderData: (prev) => prev,
    // Matches useProducts'/useProduct's convention — every mutation below already
    // invalidates this key precisely, so a remount within the window can safely
    // reuse cached data instead of always refetching on mount.
    staleTime: 60 * 1000,
  });
}

// Eligibility is entirely backend-determined (see review.service.js#getReviewEligibility
// on the server) — this hook never guesses, it just surfaces that answer.
export function useReviewEligibility(productId) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.reviewEligibility(productId),
    queryFn: () => reviewService.getReviewEligibility(productId),
    enabled: Boolean(productId) && isAuthenticated,
  });
}

export function useMyReviews(params = {}) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.myReviews(params),
    queryFn: () => reviewService.getMyReviews(params),
    enabled: isAuthenticated,
    placeholderData: (prev) => prev,
    staleTime: 60 * 1000,
  });
}

// Every mutation below can change what the product page, the eligibility check, the
// product's own rating/reviewCount, and the account "My Reviews" list each show —
// invalidate all four rather than risk a stale rating anywhere (Phase 8B §15).
function invalidateReviewData(queryClient, productId) {
  if (productId) {
    queryClient.invalidateQueries({ queryKey: ['productReviews', productId] });
    queryClient.invalidateQueries({ queryKey: queryKeys.reviewEligibility(productId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.product(productId) });
  }
  queryClient.invalidateQueries({ queryKey: ['myReviews'] });
}

// mutate({ productId, rating, title, comment, orderId? })
export function useCreateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reviewService.createReview,
    onSuccess: (_review, variables) => invalidateReviewData(queryClient, variables.productId),
  });
}

// mutate({ id, productId, rating?, title?, comment? }) — productId is carried only
// for cache invalidation, never sent to the API (review.service.js#updateReview
// strips it via { id, ...payload } destructuring).
export function useUpdateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId: _productId, ...payload }) => reviewService.updateReview(payload),
    onSuccess: (_review, variables) => invalidateReviewData(queryClient, variables.productId),
  });
}

// mutate({ id, productId })
export function useDeleteReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => reviewService.deleteReview(id),
    onSuccess: (_data, variables) => invalidateReviewData(queryClient, variables.productId),
  });
}

// mutate({ id, productId })
export function useMarkReviewHelpful() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => reviewService.markReviewHelpful(id),
    onSuccess: (_data, variables) => {
      if (variables.productId) {
        queryClient.invalidateQueries({ queryKey: ['productReviews', variables.productId] });
      }
    },
  });
}

// mutate({ id, productId, reason })
export function useReportReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) => reviewService.reportReview({ id, reason }),
    onSuccess: (_data, variables) => {
      if (variables.productId) {
        queryClient.invalidateQueries({ queryKey: ['productReviews', variables.productId] });
      }
    },
  });
}
