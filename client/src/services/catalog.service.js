import apiClient from './apiClient';

export const getCategories = (params = {}) =>
  apiClient.get('/categories', { params }).then((r) => r.data.data.categories);

export const getCategory = (idOrSlug) =>
  apiClient.get(`/categories/${idOrSlug}`).then((r) => r.data.data.category);

export const getBrands = (params = {}) => apiClient.get('/brands', { params }).then((r) => r.data.data.brands);

export const getBrand = (idOrSlug) => apiClient.get(`/brands/${idOrSlug}`).then((r) => r.data.data.brand);

export const getProducts = (params = {}) => apiClient.get('/products', { params }).then((r) => r.data.data);

export const getProduct = (idOrSlug) => apiClient.get(`/products/${idOrSlug}`).then((r) => r.data.data.product);
