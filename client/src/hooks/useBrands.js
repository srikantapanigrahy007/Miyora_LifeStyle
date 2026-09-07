import { useQuery } from '@tanstack/react-query';
import { getBrands, getBrand } from '../services/catalog.service';
import { queryKeys } from '../constants/queryKeys';

export function useBrands(params = {}) {
  return useQuery({
    queryKey: queryKeys.brands(params),
    queryFn: () => getBrands(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useBrand(idOrSlug) {
  return useQuery({
    queryKey: queryKeys.brand(idOrSlug),
    queryFn: () => getBrand(idOrSlug),
    enabled: Boolean(idOrSlug),
    staleTime: 5 * 60 * 1000,
  });
}
