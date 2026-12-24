const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

const RANGE_DAYS = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };

function rangeStart(range) {
  const days = RANGE_DAYS[range] || RANGE_DAYS['30d'];
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

// All aggregation happens in MongoDB — no order/product/user collection is ever
// pulled into Node to be summed/counted in JS.
async function getDashboard({ range } = {}) {
  const normalizedRange = RANGE_DAYS[range] ? range : '30d';
  const since = rangeStart(normalizedRange);

  const [
    totalUsers,
    totalSellers,
    totalProducts,
    totalOrders,
    pendingOrders,
    revenueAgg,
    lowStockProducts,
    revenueSeries,
    ordersSeries,
    categoryDistribution,
  ] = await Promise.all([
    User.countDocuments({ role: 'CUSTOMER' }),
    User.countDocuments({ role: 'SELLER' }),
    Product.countDocuments({}),
    Order.countDocuments({}),
    // "Needs action" — paid but not yet moved past PLACED in fulfillment.
    Order.countDocuments({ orderStatus: { $in: ['PLACED', 'CONFIRMED'] }, paymentStatus: 'PAID' }),
    // Revenue is only ever counted from orders that actually captured payment —
    // never from PENDING/FAILED orders.
    Order.aggregate([
      { $match: { paymentStatus: 'PAID' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Product.countDocuments({
      isActive: true,
      stock: { $gt: 0 },
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }),
    Order.aggregate([
      { $match: { paymentStatus: 'PAID', createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, category: { $ifNull: ['$category.name', 'Uncategorized'] }, count: 1 } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
  ]);

  return {
    range: normalizedRange,
    metrics: {
      totalUsers,
      totalSellers,
      totalProducts,
      totalOrders,
      totalRevenue: revenueAgg[0]?.total || 0,
      pendingOrders,
      lowStockProducts,
    },
    revenueSeries: revenueSeries.map((r) => ({ date: r._id, revenue: r.revenue })),
    ordersSeries: ordersSeries.map((r) => ({ date: r._id, orders: r.orders })),
    categoryDistribution,
  };
}

module.exports = { getDashboard };
