import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as cartService from '../services/cart.service';
import { queryKeys } from '../constants/queryKeys';
import { useAuth } from './useAuth';

export function useCart() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: cartService.getCart,
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

function useCartMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
  });
}

export function useAddCartItem() {
  return useCartMutation(cartService.addCartItem);
}

export function useUpdateCartItem() {
  return useCartMutation(cartService.updateCartItem);
}

export function useRemoveCartItem() {
  return useCartMutation(cartService.removeCartItem);
}

export function useClearCart() {
  return useCartMutation(cartService.clearCart);
}
