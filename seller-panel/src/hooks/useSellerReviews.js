import { useQuery } from '@tanstack/react-query';
import { getSellerReviews } from '../services/sellerReviews.service';
import { queryKeys } from '../constants/queryKeys';

export function useSellerReviews(params) {
  return useQuery({
    queryKey: queryKeys.sellerReviews(params),
    queryFn: () => getSellerReviews(params),
    placeholderData: (prev) => prev,
  });
}
