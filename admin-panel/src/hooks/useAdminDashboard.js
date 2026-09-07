import { useQuery } from '@tanstack/react-query';
import { getAdminDashboard } from '../services/adminDashboard.service';
import { queryKeys } from '../constants/queryKeys';

export function useAdminDashboard(range) {
  return useQuery({
    queryKey: queryKeys.adminDashboard({ range }),
    queryFn: () => getAdminDashboard({ range }),
    staleTime: 60 * 1000,
  });
}
