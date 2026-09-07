import apiClient from './apiClient';

export const getAdminReviews = (params = {}) => apiClient.get('/admin/reviews', { params }).then((r) => r.data.data);

export const approveReview = (id) => apiClient.patch(`/admin/reviews/${id}/approve`).then((r) => r.data.data.review);

export const unapproveReview = (id) => apiClient.patch(`/admin/reviews/${id}/unapprove`).then((r) => r.data.data.review);

export const deleteReview = (id) => apiClient.delete(`/admin/reviews/${id}`).then((r) => r.data);
