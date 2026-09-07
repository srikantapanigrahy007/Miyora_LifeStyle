import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as addressService from '../services/address.service';
import { queryKeys } from '../constants/queryKeys';
import { useAuth } from './useAuth';

export function useAddresses() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.addresses,
    queryFn: addressService.getAddresses,
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
}

function useAddressMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (addresses) => {
      queryClient.setQueryData(queryKeys.addresses, addresses);
    },
  });
}

export function useAddAddress() {
  return useAddressMutation(addressService.addAddress);
}

export function useUpdateAddress() {
  return useAddressMutation(addressService.updateAddress);
}

export function useDeleteAddress() {
  return useAddressMutation(addressService.deleteAddress);
}
