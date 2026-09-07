import apiClient from './apiClient';

export const getAddresses = () => apiClient.get('/addresses').then((r) => r.data.data.addresses);

export const addAddress = (payload) => apiClient.post('/addresses', payload).then((r) => r.data.data.addresses);

export const updateAddress = ({ id, ...payload }) =>
  apiClient.patch(`/addresses/${id}`, payload).then((r) => r.data.data.addresses);

export const deleteAddress = (id) => apiClient.delete(`/addresses/${id}`).then((r) => r.data.data.addresses);
