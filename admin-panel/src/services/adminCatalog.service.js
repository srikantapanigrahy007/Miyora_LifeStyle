// Categories/Brands/Products already have full ADMIN-authorized CRUD on their
// existing public routes (server/src/routes/{category,brand,product}.routes.js) —
// `includeInactive=true`, isFeatured, and seller reassignment are all already
// admin-gated there. Reused directly here rather than duplicating a parallel
// /admin/* surface for resources that already fully support admin operations.
import apiClient from './apiClient';

export const adminGetCategories = () =>
  apiClient.get('/categories', { params: { includeInactive: 'true' } }).then((r) => r.data.data.categories);

export const adminCreateCategory = (payload) =>
  apiClient.post('/categories', payload).then((r) => r.data.data.category);

export const adminUpdateCategory = ({ id, ...payload }) =>
  apiClient.patch(`/categories/${id}`, payload).then((r) => r.data.data.category);

export const adminDeleteCategory = (id) => apiClient.delete(`/categories/${id}`).then((r) => r.data);

export const adminGetBrands = () =>
  apiClient.get('/brands', { params: { includeInactive: 'true' } }).then((r) => r.data.data.brands);

export const adminCreateBrand = (payload) => apiClient.post('/brands', payload).then((r) => r.data.data.brand);

export const adminUpdateBrand = ({ id, ...payload }) =>
  apiClient.patch(`/brands/${id}`, payload).then((r) => r.data.data.brand);

export const adminDeleteBrand = (id) => apiClient.delete(`/brands/${id}`).then((r) => r.data);

export const adminGetProducts = (params = {}) => apiClient.get('/products', { params }).then((r) => r.data.data);

export const adminGetProduct = (id) => apiClient.get(`/products/${id}`).then((r) => r.data.data.product);

export const adminCreateProduct = (payload) => apiClient.post('/products', payload).then((r) => r.data.data.product);

export const adminUpdateProduct = ({ id, ...payload }) =>
  apiClient.patch(`/products/${id}`, payload).then((r) => r.data.data.product);

export const adminDeleteProduct = (id) => apiClient.delete(`/products/${id}`).then((r) => r.data);
