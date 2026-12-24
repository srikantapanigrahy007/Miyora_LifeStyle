import apiClient from './apiClient';

export const getReviewSummary = (productId) =>
  apiClient.get(`/ai/review-summary/${productId}`).then((r) => r.data.data.summary);

export const askShoppingAssistant = (question) =>
  apiClient.post('/ai/assistant', { question }).then((r) => r.data.data);
