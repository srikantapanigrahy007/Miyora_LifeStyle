import apiClient from './apiClient';

export const getSellerInventory = (params = {}) =>
  apiClient.get('/seller/inventory', { params }).then((r) => r.data.data);

export const updateSellerInventoryStock = ({ productId, variantId, stock }) =>
  apiClient.patch(`/seller/inventory/${productId}`, { variantId, stock }).then((r) => r.data.data.item);
