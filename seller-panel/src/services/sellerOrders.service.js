import apiClient from './apiClient';

export const getSellerOrders = (params = {}) => apiClient.get('/seller/orders', { params }).then((r) => r.data.data);

export const getSellerOrder = (id) => apiClient.get(`/seller/orders/${id}`).then((r) => r.data.data.order);

export const updateSellerOrderStatus = ({ id, itemStatus }) =>
  apiClient.patch(`/seller/orders/${id}/status`, { itemStatus }).then((r) => r.data.data.order);
