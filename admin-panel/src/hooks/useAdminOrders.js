import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAdminOrders, getAdminOrder, updateAdminOrderStatus } from '../services/adminOrders.service';
import { queryKeys } from '../constants/queryKeys';

export function useAdminOrders(params) {
  return useQuery({
    queryKey: queryKeys.adminOrders(params),
    queryFn: () => getAdminOrders(params),
    placeholderData: (prev) => prev,
  });
}

export function useAdminOrder(id) {
  return useQuery({
    queryKey: queryKeys.adminOrder(id),
    queryFn: () => getAdminOrder(id),
    enabled: Boolean(id),
  });
}

export function useUpdateAdminOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminOrderStatus,
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.adminOrder(order._id), order);
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
  });
}
