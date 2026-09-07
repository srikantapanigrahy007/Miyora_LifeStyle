import apiClient from './apiClient';

export const getProductReviews = (productId, params = {}) =>
  apiClient.get(`/products/${productId}/reviews`, { params }).then((r) => r.data.data);

export const getReviewEligibility = (productId) =>
  apiClient.get(`/products/${productId}/reviews/eligibility`).then((r) => r.data.data);

export const createReview = ({ productId, ...payload }) =>
  apiClient.post(`/products/${productId}/reviews`, payload).then((r) => r.data.data.review);

export const getMyReviews = (params = {}) => apiClient.get('/reviews/mine', { params }).then((r) => r.data.data);

export const updateReview = ({ id, ...payload }) =>
  apiClient.patch(`/reviews/${id}`, payload).then((r) => r.data.data.review);

export const deleteReview = (id) => apiClient.delete(`/reviews/${id}`).then((r) => r.data);

export const markReviewHelpful = (id) => apiClient.post(`/reviews/${id}/helpful`).then((r) => r.data.data);

export const reportReview = ({ id, reason }) =>
  apiClient.post(`/reviews/${id}/report`, { reason }).then((r) => r.data.data);
