import apiClient from './apiClient';

export const generateProductDescription = (payload) =>
  apiClient.post('/ai/product-description', payload).then((r) => r.data.data);
