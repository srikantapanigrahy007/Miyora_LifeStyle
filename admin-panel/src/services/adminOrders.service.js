import apiClient from './apiClient';

export const getAdminOrders = (params = {}) => apiClient.get('/admin/orders', { params }).then((r) => r.data.data);

export const getAdminOrder = (id) => apiClient.get(`/admin/orders/${id}`).then((r) => r.data.data.order);

export const updateAdminOrderStatus = ({ id, orderStatus }) =>
  apiClient.patch(`/admin/orders/${id}/status`, { orderStatus }).then((r) => r.data.data.order);
