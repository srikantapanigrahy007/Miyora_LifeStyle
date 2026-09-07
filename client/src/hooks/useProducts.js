import { useQuery } from '@tanstack/react-query';
import { getProducts, getProduct } from '../services/catalog.service';
import { queryKeys } from '../constants/queryKeys';

export function useProducts(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.products(params),
    queryFn: () => getProducts(params),
    placeholderData: (previousData) => previousData,
    staleTime: 60 * 1000,
    ...options,
  });
}

export function useProduct(idOrSlug) {
  return useQuery({
    queryKey: queryKeys.product(idOrSlug),
    queryFn: () => getProduct(idOrSlug),
    enabled: Boolean(idOrSlug),
    staleTime: 60 * 1000,
  });
}
