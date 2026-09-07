import apiClient from './apiClient';

export const getSellerReviews = (params = {}) => apiClient.get('/seller/reviews', { params }).then((r) => r.data.data);
