import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as wishlistService from '../services/wishlist.service';
import { queryKeys } from '../constants/queryKeys';
import { useAuth } from './useAuth';

export function useWishlist() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.wishlist,
    queryFn: wishlistService.getWishlist,
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

function useWishlistMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (products) => {
      queryClient.setQueryData(queryKeys.wishlist, products);
    },
  });
}

export function useAddWishlistProduct() {
  return useWishlistMutation(wishlistService.addWishlistProduct);
}

export function useRemoveWishlistProduct() {
  return useWishlistMutation(wishlistService.removeWishlistProduct);
}

export function useClearWishlist() {
  return useWishlistMutation(wishlistService.clearWishlist);
}

// Convenience selector so components (ProductCard, PDP) don't each re-derive this.
export function useIsWishlisted(productId) {
  const { data } = useWishlist();
  return Boolean(data?.some((p) => p._id === productId));
}
