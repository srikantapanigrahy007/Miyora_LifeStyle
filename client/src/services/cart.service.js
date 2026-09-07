import apiClient from './apiClient';

export const getCart = () => apiClient.get('/cart').then((r) => r.data.data.cart);

export const addCartItem = (payload) => apiClient.post('/cart/items', payload).then((r) => r.data.data.cart);

export const updateCartItem = ({ itemId, quantity }) =>
  apiClient.patch(`/cart/items/${itemId}`, { quantity }).then((r) => r.data.data.cart);

export const removeCartItem = (itemId) => apiClient.delete(`/cart/items/${itemId}`).then((r) => r.data.data.cart);

export const clearCart = () => apiClient.delete('/cart').then((r) => r.data.data.cart);
