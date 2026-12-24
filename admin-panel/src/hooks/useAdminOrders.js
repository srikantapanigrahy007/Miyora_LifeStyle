import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAdminOrders,
  getAdminOrder,
  updateAdminOrderStatus,
  retryAdminOrderStock,
  refundAdminOrder,
  syncAdminOrderRefund,
  decideAdminOrderReturn,
  markAdminOrderReturnReceived,
} from '../services/adminOrders.service';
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
      queryClient.setQueryData(queryKeys.adminOrder(order._id), (old) => ({ ...old, ...order }));
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
  });
}

function useAdminOrderAction(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.adminOrder(order._id), (old) => ({ ...old, ...order }));
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
  });
}

export function useRetryAdminOrderStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: retryAdminOrderStock,
    onSuccess: (result) => {
      queryClient.setQueryData(queryKeys.adminOrder(result.data.order._id), (old) => ({ ...old, ...result.data.order }));
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
  });
}

export function useRefundAdminOrder() {
  return useAdminOrderAction(refundAdminOrder);
}

export function useSyncAdminOrderRefund() {
  return useAdminOrderAction(syncAdminOrderRefund);
}

export function useDecideAdminOrderReturn() {
  return useAdminOrderAction(decideAdminOrderReturn);
}

export function useMarkAdminOrderReturnReceived() {
  return useAdminOrderAction(markAdminOrderReturnReceived);
}
