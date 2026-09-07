const Product = require('../models/Product');
const Order = require('../models/Order');

// All aggregation happens in MongoDB, scoped to this seller's own product ids —
// no order/product collection is ever pulled into Node to be summed in JS, and no
// other seller's data ever enters these queries.
async function getSellerDashboard(sellerId) {
  const sellerProductIds = await Product.find({ seller: sellerId }).distinct('_id');

  const [totalProducts, activeProducts, lowStockProducts, outOfStockProducts, orderStats] = await Promise.all([
    Product.countDocuments({ seller: sellerId }),
    Product.countDocuments({ seller: sellerId, isActive: true }),
    Product.countDocuments({
      seller: sellerId,
      isActive: true,
      stock: { $gt: 0 },
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }),
    Product.countDocuments({ seller: sellerId, stock: { $lte: 0 } }),
    sellerProductIds.length === 0
      ? Promise.resolve([])
      : Order.aggregate([
          // Revenue/order counts only ever come from orders that actually captured
          // payment and weren't cancelled — never PENDING/FAILED payments.
          { $match: { paymentStatus: 'PAID', orderStatus: { $ne: 'CANCELLED' } } },
          { $unwind: '$items' },
          { $match: { 'items.product': { $in: sellerProductIds } } },
          { $group: { _id: '$_id', orderRevenue: { $sum: '$items.subtotal' } } },
          { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$orderRevenue' } } },
        ]),
  ]);

  const { orders = 0, revenue = 0 } = orderStats[0] || {};

  return {
    totalProducts,
    activeProducts,
    inactiveProducts: totalProducts - activeProducts,
    lowStockProducts,
    outOfStockProducts,
    orders,
    revenue,
  };
}

module.exports = { getSellerDashboard };
