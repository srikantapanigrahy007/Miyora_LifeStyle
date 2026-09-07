import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSellerInventory, updateSellerInventoryStock } from '../services/sellerInventory.service';
import { queryKeys } from '../constants/queryKeys';

export function useSellerInventory(params) {
  return useQuery({
    queryKey: queryKeys.sellerInventory(params),
    queryFn: () => getSellerInventory(params),
    placeholderData: (prev) => prev,
  });
}

export function useUpdateSellerInventoryStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSellerInventoryStock,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seller', 'inventory'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.sellerDashboard });
    },
  });
}
