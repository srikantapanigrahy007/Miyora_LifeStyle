import { useQuery } from '@tanstack/react-query';
import { getCategories, getCategory } from '../services/catalog.service';
import { queryKeys } from '../constants/queryKeys';

export function useCategories(params = {}) {
  return useQuery({
    queryKey: queryKeys.categories(params),
    queryFn: () => getCategories(params),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCategory(idOrSlug) {
  return useQuery({
    queryKey: queryKeys.category(idOrSlug),
    queryFn: () => getCategory(idOrSlug),
    enabled: Boolean(idOrSlug),
    staleTime: 5 * 60 * 1000,
  });
}
