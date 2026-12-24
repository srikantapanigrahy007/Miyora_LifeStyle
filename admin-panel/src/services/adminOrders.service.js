import apiClient from './apiClient';

export const getAdminOrders = (params = {}) => apiClient.get('/admin/orders', { params }).then((r) => r.data.data);

export const getAdminOrder = (id) => apiClient.get(`/admin/orders/${id}`).then((r) => r.data.data.order);

export const updateAdminOrderStatus = ({ id, orderStatus }) =>
  apiClient.patch(`/admin/orders/${id}/status`, { orderStatus }).then((r) => r.data.data.order);

export const retryAdminOrderStock = (id) => apiClient.post(`/admin/orders/${id}/retry-stock`).then((r) => r.data);

export const refundAdminOrder = (id) => apiClient.post(`/admin/orders/${id}/refund`).then((r) => r.data.data.order);

export const syncAdminOrderRefund = (id) =>
  apiClient.post(`/admin/orders/${id}/refund-status`).then((r) => r.data.data.order);

export const decideAdminOrderReturn = ({ id, decision, note }) =>
  apiClient.patch(`/admin/orders/${id}/return`, { decision, note }).then((r) => r.data.data.order);

export const markAdminOrderReturnReceived = (id) =>
  apiClient.post(`/admin/orders/${id}/return-received`).then((r) => r.data.data.order);
