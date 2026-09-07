import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminCatalogService from '../services/adminCatalog.service';
import { queryKeys } from '../constants/queryKeys';

export function useAdminCategories() {
  return useQuery({
    queryKey: queryKeys.adminCategories,
    queryFn: adminCatalogService.adminGetCategories,
  });
}

function useCategoryMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminCategories }),
  });
}

export function useCreateCategory() {
  return useCategoryMutation(adminCatalogService.adminCreateCategory);
}
export function useUpdateCategory() {
  return useCategoryMutation(adminCatalogService.adminUpdateCategory);
}
export function useDeleteCategory() {
  return useCategoryMutation(adminCatalogService.adminDeleteCategory);
}

export function useAdminBrands() {
  return useQuery({
    queryKey: queryKeys.adminBrands,
    queryFn: adminCatalogService.adminGetBrands,
  });
}

function useBrandMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminBrands }),
  });
}

export function useCreateBrand() {
  return useBrandMutation(adminCatalogService.adminCreateBrand);
}
export function useUpdateBrand() {
  return useBrandMutation(adminCatalogService.adminUpdateBrand);
}
export function useDeleteBrand() {
  return useBrandMutation(adminCatalogService.adminDeleteBrand);
}

export function useAdminProducts(params) {
  return useQuery({
    queryKey: queryKeys.adminProducts(params),
    queryFn: () => adminCatalogService.adminGetProducts(params),
    placeholderData: (prev) => prev,
  });
}

export function useAdminProduct(id) {
  return useQuery({
    queryKey: queryKeys.adminProduct(id),
    queryFn: () => adminCatalogService.adminGetProduct(id),
    enabled: Boolean(id),
  });
}

function useProductMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'product'] }),
  });
}

export function useCreateProduct() {
  return useProductMutation(adminCatalogService.adminCreateProduct);
}
export function useUpdateProduct() {
  return useProductMutation(adminCatalogService.adminUpdateProduct);
}
export function useDeleteProduct() {
  return useProductMutation(adminCatalogService.adminDeleteProduct);
}
