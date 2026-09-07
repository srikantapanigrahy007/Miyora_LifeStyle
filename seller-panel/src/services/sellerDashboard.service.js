import apiClient from './apiClient';

export const getSellerDashboard = () => apiClient.get('/seller/dashboard').then((r) => r.data.data);
