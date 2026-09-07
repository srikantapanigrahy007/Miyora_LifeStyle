import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../services/apiClient';
import { queryKeys } from '../constants/queryKeys';

// Category/brand OPTIONS for building product forms and filters — these hit the
// PUBLIC /categories and /brands endpoints (with includeInactive=true, which the
// backend only honors for an actual ADMIN caller and silently ignores otherwise) —
// safe to call from any authenticated app. Kept separate from useAdminCatalog.js's
// admin-only CREATE/UPDATE/DELETE hooks so ProductForm.jsx (shared with
// seller-panel) never has to import anything admin-only.
export function useCategoryOptions() {
  return useQuery({
    queryKey: queryKeys.categoryOptions,
    queryFn: () =>
      apiClient.get('/categories', { params: { includeInactive: 'true' } }).then((r) => r.data.data.categories),
  });
}

export function useBrandOptions() {
  return useQuery({
    queryKey: queryKeys.brandOptions,
    queryFn: () => apiClient.get('/brands', { params: { includeInactive: 'true' } }).then((r) => r.data.data.brands),
  });
}

// POST /brands allows SELLER or ADMIN (see server's brand.routes.js) — used by
// ProductForm's inline "New brand" affordance so a seller isn't blocked from
// listing a product just because its brand isn't in the catalog yet.
export function useCreateBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => apiClient.post('/brands', payload).then((r) => r.data.data.brand),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.brandOptions });
    },
  });
}
