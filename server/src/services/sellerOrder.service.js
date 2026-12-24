const Order = require('../models/Order');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { ITEM_STATUS_FLOW } = require('../constants/order.constants');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mapToObject(value) {
  if (!value) return {};
  if (value instanceof Map) return Object.fromEntries(value);
  return value;
}

async function getSellerProductIds(sellerId) {
  return Product.find({ seller: sellerId }).distinct('_id');
}

function serializeSellerItem(item) {
  return {
    product: item.product,
    variantId: item.variantId,
    productName: item.productName,
    sku: item.sku,
    image: item.image,
    selectedAttributes: mapToObject(item.selectedAttributes),
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    subtotal: item.subtotal,
    itemStatus: item.itemStatus,
  };
}

// Reduces a full (possibly multi-vendor) order down to only this seller's own line
// items and their combined amount. This is the one function every seller-facing
// order read/write goes through — nothing downstream ever sees another seller's
// items or the order's whole-order total (which would partially reveal other
// sellers' revenue).
function scopeOrderToSeller(order, sellerProductIdSet) {
  const sellerItems = order.items.filter((item) => sellerProductIdSet.has(String(item.product)));
  const sellerAmount = sellerItems.reduce((sum, item) => sum + item.subtotal, 0);
  return { sellerItems, sellerAmount };
}

function serializeSellerOrder(order, sellerItems, sellerAmount) {
  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    returnStatus: order.returnStatus || 'NONE',
    items: sellerItems.map(serializeSellerItem),
    sellerAmount,
    // Only what's needed to fulfil the shipment — name/phone/address, nothing else
    // about the customer's account, and no payment identifiers.
    shippingAddress: order.shippingAddress,
  };
}

async function getSellerOrders(sellerId, { page, limit, search, status } = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const sellerProductIds = await getSellerProductIds(sellerId);
  if (sellerProductIds.length === 0) {
    return { orders: [], pagination: { page: 1, limit: limitNum, total: 0, totalPages: 1 } };
  }

  const filter = {};
  if (search) {
    filter.orderNumber = { $regex: escapeRegex(String(search)), $options: 'i' };
  }
  // "status" here means the seller's OWN item status (PLACED/PACKED/SHIPPED), not
  // the order-level orderStatus — a seller's update never touches orderStatus (see
  // updateSellerOrderItemStatus), so filtering on that field would never match what
  // they just changed. $elemMatch keeps both conditions on the SAME array element,
  // so this only matches when one of the seller's own items has the given status —
  // not just any item anywhere in a multi-vendor order.
  if (status) {
    filter.items = { $elemMatch: { product: { $in: sellerProductIds }, itemStatus: status } };
  } else {
    filter['items.product'] = { $in: sellerProductIds };
  }

  const skip = (pageNum - 1) * limitNum;
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Order.countDocuments(filter),
  ]);

  const sellerProductIdSet = new Set(sellerProductIds.map(String));

  return {
    orders: orders.map((order) => {
      const { sellerItems, sellerAmount } = scopeOrderToSeller(order, sellerProductIdSet);
      return {
        _id: order._id,
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        itemCount: sellerItems.reduce((sum, i) => sum + i.quantity, 0),
        sellerAmount,
        // orderStatus above never moves when a seller updates their own items
        // (see updateSellerOrderItemStatus) — without this, the list had no way
        // to show that progress at all, only the detail page did. Deduped since a
        // multi-item order for this seller could have items at different stages.
        itemStatuses: [...new Set(sellerItems.map((i) => i.itemStatus))],
      };
    }),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  };
}

async function getSellerOrderById(sellerId, orderId) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const sellerProductIds = await getSellerProductIds(sellerId);
  const sellerProductIdSet = new Set(sellerProductIds.map(String));
  const { sellerItems, sellerAmount } = scopeOrderToSeller(order, sellerProductIdSet);

  if (sellerItems.length === 0) {
    // None of this order's items belong to this seller — 404, not 403, so this
    // never confirms the order even exists to someone uninvolved with it.
    throw new ApiError(404, 'Order not found');
  }

  return serializeSellerOrder(order, sellerItems, sellerAmount);
}

// A seller may only ever move THEIR OWN items forward through the fulfillment
// steps that are genuinely theirs to declare — packed, shipped, and (by explicit
// product decision) delivered, reporting what happened on their end — never
// OUT_FOR_DELIVERY (a courier-only event this app has no visibility into), never
// CANCELLED, and never the order-level orderStatus/paymentStatus directly. The
// customer independently confirms delivery for themselves (see
// order.service.js#confirmDelivery) rather than trusting the seller's DELIVERED
// alone — that confirmation is what actually moves orderStatus.
const SELLER_SETTABLE_ITEM_STATUSES = ['PACKED', 'SHIPPED', 'DELIVERED'];

async function updateSellerOrderItemStatus(sellerId, orderId, itemStatus) {
  if (!SELLER_SETTABLE_ITEM_STATUSES.includes(itemStatus)) {
    throw new ApiError(400, 'Invalid item status');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const sellerProductIds = await getSellerProductIds(sellerId);
  const sellerProductIdSet = new Set(sellerProductIds.map(String));
  const sellerItemIndexes = order.items
    .map((item, idx) => (sellerProductIdSet.has(String(item.product)) ? idx : -1))
    .filter((idx) => idx !== -1);

  if (sellerItemIndexes.length === 0) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentStatus !== 'PAID') {
    throw new ApiError(409, 'Only paid orders can be moved through fulfillment statuses');
  }
  if (['CANCELLED', 'PAYMENT_REVIEW_REQUIRED'].includes(order.orderStatus)) {
    throw new ApiError(409, 'This order cannot be updated right now');
  }

  const targetRank = ITEM_STATUS_FLOW.indexOf(itemStatus);
  const isBackward = sellerItemIndexes.some((idx) => {
    const currentRank = ITEM_STATUS_FLOW.indexOf(order.items[idx].itemStatus);
    return currentRank === -1 || currentRank > targetRank;
  });
  if (isBackward) {
    throw new ApiError(409, `Item status can only move forward. Some of your items are already past ${itemStatus}.`);
  }

  const updated = await Order.findOneAndUpdate(
    {
      _id: order._id,
      paymentStatus: 'PAID',
      orderStatus: { $nin: ['CANCELLED', 'PAYMENT_REVIEW_REQUIRED'] },
    },
    { $set: { 'items.$[mine].itemStatus': itemStatus } },
    {
      returnDocument: 'after',
      arrayFilters: [{ 'mine.product': { $in: sellerProductIds }, 'mine.itemStatus': { $in: ITEM_STATUS_FLOW } }],
    }
  );
  if (!updated) {
    throw new ApiError(409, 'This order cannot be updated right now');
  }

  const { sellerItems, sellerAmount } = scopeOrderToSeller(updated, sellerProductIdSet);
  return serializeSellerOrder(updated, sellerItems, sellerAmount);
}

module.exports = { getSellerOrders, getSellerOrderById, updateSellerOrderItemStatus };
