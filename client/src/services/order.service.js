import apiClient from './apiClient';

export const getOrders = (params = {}) => apiClient.get('/orders', { params }).then((r) => r.data.data);

export const getOrder = (id) => apiClient.get(`/orders/${id}`).then((r) => r.data.data.order);

export const createPaymentOrder = (addressId) =>
  apiClient.post('/orders/payment/create', { addressId }).then((r) => r.data.data);

export const verifyPayment = (payload) =>
  apiClient.post('/orders/payment/verify', payload).then((r) => r.data.data.order);

export const cancelOrder = ({ id, reason }) =>
  apiClient.post(`/orders/${id}/cancel`, reason ? { reason } : {}).then((r) => r.data.data.order);

export const confirmDelivery = (id) =>
  apiClient.post(`/orders/${id}/confirm-delivery`).then((r) => r.data.data.order);

export const requestReturn = ({ id, reason }) =>
  apiClient.post(`/orders/${id}/return`, { reason }).then((r) => r.data.data.order);
