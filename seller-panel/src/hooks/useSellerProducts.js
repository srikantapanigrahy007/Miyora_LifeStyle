import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as sellerProductsService from '../services/sellerProducts.service';
import { queryKeys } from '../constants/queryKeys';

export function useSellerProducts(params) {
  return useQuery({
    queryKey: queryKeys.sellerProducts(params),
    queryFn: () => sellerProductsService.getSellerProducts(params),
    placeholderData: (prev) => prev,
  });
}

export function useSellerProduct(id) {
  return useQuery({
    queryKey: queryKeys.sellerProduct(id),
    queryFn: () => sellerProductsService.getSellerProduct(id),
    enabled: Boolean(id),
  });
}

function useProductMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['seller', 'product'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.sellerDashboard });
    },
  });
}

export function useCreateSellerProduct() {
  return useProductMutation(sellerProductsService.createSellerProduct);
}
export function useUpdateSellerProduct() {
  return useProductMutation(sellerProductsService.updateSellerProduct);
}
export function useUpdateSellerProductStatus() {
  return useProductMutation(sellerProductsService.updateSellerProductStatus);
}
