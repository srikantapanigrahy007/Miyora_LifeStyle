import apiClient from './apiClient';

export const getSellerProducts = (params = {}) =>
  apiClient.get('/seller/products', { params }).then((r) => r.data.data);

export const getSellerProduct = (id) => apiClient.get(`/seller/products/${id}`).then((r) => r.data.data.product);

export const createSellerProduct = (payload) =>
  apiClient.post('/seller/products', payload).then((r) => r.data.data.product);

export const updateSellerProduct = ({ id, ...payload }) =>
  apiClient.patch(`/seller/products/${id}`, payload).then((r) => r.data.data.product);

export const updateSellerProductStatus = ({ id, isActive }) =>
  apiClient.patch(`/seller/products/${id}/status`, { isActive }).then((r) => r.data.data.product);
