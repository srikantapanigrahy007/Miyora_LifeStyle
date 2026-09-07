import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAdminInventory, updateInventoryStock } from '../services/adminInventory.service';
import { queryKeys } from '../constants/queryKeys';

export function useAdminInventory(params) {
  return useQuery({
    queryKey: queryKeys.adminInventory(params),
    queryFn: () => getAdminInventory(params),
    placeholderData: (prev) => prev,
  });
}

export function useUpdateInventoryStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateInventoryStock,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboard({}) });
    },
  });
}
