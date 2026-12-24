import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as orderService from '../services/order.service';
import { queryKeys } from '../constants/queryKeys';
import { useAuth } from './useAuth';

export function useOrders(params = {}) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.orders(params),
    queryFn: () => orderService.getOrders(params),
    enabled: isAuthenticated,
  });
}

export function useOrder(id) {
  return useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () => orderService.getOrder(id),
    enabled: Boolean(id),
    // A seller updates item-level fulfillment status from an entirely separate
    // app/session — there's no invalidation call that could ever reach this
    // query, so without polling this page would only ever show whatever it
    // fetched on its very first mount. Stops once the order reaches a terminal
    // state instead of polling forever.
    refetchOnWindowFocus: true,
    refetchInterval: (query) => {
      const order = query.state.data;
      if (!order) return false;
      const waitingOnRefund = order.refundStatus === 'PROCESSING';
      const waitingOnReturn = ['REQUESTED', 'APPROVED'].includes(order.returnStatus);
      if (['DELIVERED', 'CANCELLED'].includes(order.orderStatus) && !waitingOnRefund && !waitingOnReturn) return false;
      return 15 * 1000;
    },
  });
}

export function useCreatePaymentOrder() {
  return useMutation({ mutationFn: orderService.createPaymentOrder });
}

export function useVerifyPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.verifyPayment,
    onSuccess: () => {
      // The verified payment mutated server-side cart/stock state — drop the cached
      // cart and order list so the next read reflects it instead of stale data.
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.cancelOrder,
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.order(order._id), order);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useConfirmDelivery() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.confirmDelivery,
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.order(order._id), order);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useRequestReturn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.requestReturn,
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.order(order._id), order);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}
