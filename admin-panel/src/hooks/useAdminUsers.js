import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminUsersService from '../services/adminUsers.service';
import { queryKeys } from '../constants/queryKeys';

export function useAdminUsers(params) {
  return useQuery({
    queryKey: queryKeys.adminUsers(params),
    queryFn: () => adminUsersService.getAdminUsers(params),
    placeholderData: (prev) => prev,
  });
}

export function useAdminUser(id) {
  return useQuery({
    queryKey: ['admin', 'user', id],
    queryFn: () => adminUsersService.getAdminUser(id),
    enabled: Boolean(id),
  });
}

export function useAdminSellers(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.adminSellers(params),
    queryFn: () => adminUsersService.getAdminSellers(params),
    placeholderData: (prev) => prev,
    ...options,
  });
}

// `options` lets the sidebar badge pass `refetchInterval` to poll for new
// applications without the full applications page needing to do the same.
export function useSellerApplications(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.adminSellerApplications(params),
    queryFn: () => adminUsersService.getSellerApplications(params),
    placeholderData: (prev) => prev,
    ...options,
  });
}

function useUserMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'sellers'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'sellerApplications'] });
    },
  });
}

export function useUpdateUserStatus() {
  return useUserMutation(adminUsersService.updateUserStatus);
}

export function useUpdateUserRole() {
  return useUserMutation(adminUsersService.updateUserRole);
}

// Approving turns the applicant into an actual seller, so both /admin/sellers and
// /admin/users need to reflect that too, not just the applications list.
export function useApproveSellerApplication() {
  return useUserMutation(adminUsersService.approveSellerApplication);
}

export function useRejectSellerApplication() {
  return useUserMutation(adminUsersService.rejectSellerApplication);
}
