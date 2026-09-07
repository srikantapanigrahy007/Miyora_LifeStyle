export const queryKeys = {
  categoryOptions: ['categoryOptions'],
  brandOptions: ['brandOptions'],
  sellerDashboard: ['seller', 'dashboard'],
  sellerProducts: (params) => ['seller', 'products', params],
  sellerProduct: (id) => ['seller', 'product', id],
  sellerInventory: (params) => ['seller', 'inventory', params],
  sellerOrders: (params) => ['seller', 'orders', params],
  sellerOrder: (id) => ['seller', 'order', id],
  sellerReviews: (params) => ['seller', 'reviews', params],
};
