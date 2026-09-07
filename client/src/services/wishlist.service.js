import apiClient from './apiClient';

export const getWishlist = () => apiClient.get('/wishlist').then((r) => r.data.data.products);

export const addWishlistProduct = (productId) =>
  apiClient.post(`/wishlist/${productId}`).then((r) => r.data.data.products);

export const removeWishlistProduct = (productId) =>
  apiClient.delete(`/wishlist/${productId}`).then((r) => r.data.data.products);

export const clearWishlist = () => apiClient.delete('/wishlist').then((r) => r.data.data.products);
