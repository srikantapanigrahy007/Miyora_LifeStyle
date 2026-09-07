import apiClient from './apiClient';

export const getAdminInventory = (params = {}) =>
  apiClient.get('/admin/inventory', { params }).then((r) => r.data.data);

export const updateInventoryStock = ({ productId, variantId, stock }) =>
  apiClient.patch(`/admin/inventory/${productId}`, { variantId, stock }).then((r) => r.data.data.item);
