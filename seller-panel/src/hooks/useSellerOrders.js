import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSellerOrders, getSellerOrder, updateSellerOrderStatus } from '../services/sellerOrders.service';
import { queryKeys } from '../constants/queryKeys';

export function useSellerOrders(params) {
  return useQuery({
    queryKey: queryKeys.sellerOrders(params),
    queryFn: () => getSellerOrders(params),
    placeholderData: (prev) => prev,
  });
}

export function useSellerOrder(id) {
  return useQuery({
    queryKey: queryKeys.sellerOrder(id),
    queryFn: () => getSellerOrder(id),
    enabled: Boolean(id),
  });
}

export function useUpdateSellerOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSellerOrderStatus,
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.sellerOrder(order._id), order);
      queryClient.invalidateQueries({ queryKey: ['seller', 'orders'] });
    },
  });
}
