import { useQuery } from '@tanstack/react-query';
import { getSellerDashboard } from '../services/sellerDashboard.service';
import { queryKeys } from '../constants/queryKeys';

export function useSellerDashboard() {
  return useQuery({
    queryKey: queryKeys.sellerDashboard,
    queryFn: getSellerDashboard,
    staleTime: 60 * 1000,
  });
}
