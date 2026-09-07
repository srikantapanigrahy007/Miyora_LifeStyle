const crypto = require('crypto');
const Razorpay = require('razorpay');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const env = require('../config/env');
const logger = require('../utils/logger');
const ApiError = require('../utils/ApiError');
const isValidObjectId = require('../utils/isValidObjectId');
const { CUSTOMER_CANCELLABLE_STATUSES } = require('../constants/order.constants');

// No shipping-provider/tax-engine integration in this phase — flat free shipping is
// an intentional placeholder, not a real shipping calculation.
const SHIPPING_AMOUNT = 0;

function mapToObject(value) {
  if (!value) return {};
  if (value instanceof Map) return Object.fromEntries(value);
  return value;
}

function getRazorpayClient() {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw new ApiError(500, 'Payments are not configured on this server');
  }
  return new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret });
}

function generateOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MYR-${stamp}${random}`;
}

function isProductActive(product) {
  return Boolean(product.isActive && product.brand?.isActive !== false && product.category?.isActive !== false);
}

// Re-validates the customer's live cart against the current catalog and turns it
// into authoritative, price-snapshotted order line items. Throws on ANY problem —
// unlike the cart's own GET (which just flags issues for display), checkout must
// never proceed on stale/invalid data.
async function buildOrderItemsFromCart(userId) {
  const cart = await Cart.findOne({ user: userId });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty');
  }

  const productIds = [...new Set(cart.items.map((i) => String(i.product)))];
  const products = await Product.find({ _id: { $in: productIds } })
    .populate('brand', 'name isActive')
    .populate('category', 'isActive');
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const orderItems = [];
  let subtotal = 0;

  cart.items.forEach((item) => {
    const product = productMap.get(String(item.product));
    if (!product) {
      throw new ApiError(409, `${item.nameSnapshot} is no longer available. Please review your cart.`);
    }
    if (!isProductActive(product)) {
      throw new ApiError(409, `${product.name} is currently unavailable. Please review your cart.`);
    }

    let variant = null;
    if (item.variantId) {
      variant = product.variants.id(item.variantId);
      if (!variant) {
        throw new ApiError(409, `A selected option for ${product.name} is no longer available. Please review your cart.`);
      }
    }

    const stock = variant ? variant.stock : product.stock;
    if (stock <= 0) {
      throw new ApiError(409, `${product.name} is out of stock. Please update your cart.`);
    }
    if (item.quantity > stock) {
      throw new ApiError(409, `Only ${stock} unit(s) of ${product.name} are available. Please update your cart.`);
    }

    const unitPrice = variant?.price ?? product.price;
    const lineSubtotal = unitPrice * item.quantity;
    subtotal += lineSubtotal;

    orderItems.push({
      product: product._id,
      variantId: item.variantId || null,
      productName: product.name,
      brandName: product.brand?.name || '',
      sku: variant ? variant.sku : product.sku,
      image: item.imageSnapshot || product.images?.[0]?.url || '',
      selectedAttributes: mapToObject(variant?.attributes),
      quantity: item.quantity,
      unitPrice,
      subtotal: lineSubtotal,
    });
  });

  return { orderItems, subtotal };
}

async function getAddressSnapshot(userId, addressId) {
  const user = await User.findById(userId);
  const address = user.addresses.id(addressId);
  if (!address) {
    throw new ApiError(400, 'Selected address not found');
  }
  return {
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2 || '',
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
  };
}

async function createPaymentOrder(userId, addressId) {
  if (!isValidObjectId(addressId)) {
    throw new ApiError(400, 'Invalid address');
  }

  const shippingAddress = await getAddressSnapshot(userId, addressId);
  const { orderItems, subtotal } = await buildOrderItemsFromCart(userId);

  const shippingAmount = SHIPPING_AMOUNT;
  const discountAmount = 0;
  const totalAmount = subtotal + shippingAmount - discountAmount;

  const razorpay = getRazorpayClient();
  const orderNumber = generateOrderNumber();

  let razorpayOrder;
  try {
    razorpayOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: 'INR',
      receipt: orderNumber,
      notes: { userId: String(userId) },
    });
  } catch (err) {
    // The Razorpay SDK puts the actual diagnostic info on err.statusCode/err.error
    // (a {code, description} pair), not err.message (which is undefined for API
    // errors) — log those instead so failures are actually diagnosable. Neither
    // field can ever contain the key secret or any request credentials.
    logger.error('Razorpay order creation failed:', {
      statusCode: err.statusCode,
      error: err.error,
    });
    throw new ApiError(502, 'Unable to initiate payment right now. Please try again.');
  }

  const order = await Order.create({
    orderNumber,
    user: userId,
    items: orderItems,
    shippingAddress,
    subtotal,
    shippingAmount,
    discountAmount,
    totalAmount,
    razorpayOrderId: razorpayOrder.id,
    paymentStatus: 'PENDING',
    orderStatus: 'PLACED',
  });

  return {
    order: serializeOrder(order),
    razorpay: {
      keyId: env.razorpay.keyId,
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
    },
  };
}

function isValidSignature(orderId, paymentId, signature) {
  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(String(signature || ''));
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

async function decrementVariantStock(productId, variantId, quantity) {
  const result = await Product.updateOne(
    { _id: productId, 'variants._id': variantId, 'variants.stock': { $gte: quantity } },
    { $inc: { 'variants.$.stock': -quantity, stock: -quantity } }
  );
  return result.matchedCount > 0;
}

async function decrementBaseStock(productId, quantity) {
  const result = await Product.updateOne(
    { _id: productId, stock: { $gte: quantity } },
    { $inc: { stock: -quantity } }
  );
  return result.matchedCount > 0;
}

// No multi-document transactions (the local MongoDB is a standalone instance, not a
// replica set) — each line item is decremented with its own atomic, stock-guarded
// update instead ($inc gated by a stock >= quantity filter, so it can never drive
// stock negative). This cannot fully close the narrow race between payment-order
// creation and verification (stock can still run out in that window); what it CAN
// guarantee is that the order never falsely claims to be fully decremented when it
// isn't. `stockDecremented` is only set true when EVERY line succeeded — the caller
// (verifyPayment) is responsible for flagging the order for review when it doesn't,
// rather than silently treating a short-stock order as fully fulfilled.
async function decrementStockForOrder(order) {
  if (order.stockDecremented) return { allSucceeded: true };

  const results = [];
  // eslint-disable-next-line no-restricted-syntax
  for (const item of order.items) {
    // eslint-disable-next-line no-await-in-loop
    const ok = item.variantId
      ? await decrementVariantStock(item.product, item.variantId, item.quantity)
      : await decrementBaseStock(item.product, item.quantity);
    results.push(ok);
    if (!ok) {
      logger.warn(
        `Stock short at fulfillment for order ${order.orderNumber}: product ${item.product} requested ${item.quantity}`
      );
    }
  }

  const allSucceeded = results.every(Boolean);
  order.stockDecremented = allSucceeded;
  return { allSucceeded };
}

async function clearPurchasedCartItems(userId, orderItems) {
  const pullConditions = orderItems.map((item) => ({
    product: item.product,
    variantId: item.variantId || null,
  }));
  await Cart.updateOne({ user: userId }, { $pull: { items: { $or: pullConditions } } });
}

async function verifyPayment(userId, { razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const order = await Order.findOne({ razorpayOrderId, user: userId });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  // Idempotent replay — payment already confirmed, don't reprocess (no double
  // stock decrement, no duplicate order).
  if (order.paymentStatus === 'PAID') {
    return serializeOrder(order);
  }

  if (!env.razorpay.keySecret) {
    throw new ApiError(500, 'Payments are not configured on this server');
  }

  const signatureValid = isValidSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
  if (!signatureValid) {
    order.paymentStatus = 'FAILED';
    await order.save();
    throw new ApiError(400, 'Payment verification failed');
  }

  order.paymentStatus = 'PAID';
  order.razorpayPaymentId = razorpayPaymentId;
  order.razorpaySignature = razorpaySignature;

  try {
    await order.save();
  } catch (err) {
    // A concurrent duplicate verification request won the race and already saved
    // this same razorpayPaymentId (unique index) — return that result instead of
    // erroring or double-processing.
    if (err.code === 11000) {
      const existing = await Order.findOne({ razorpayOrderId });
      return serializeOrder(existing);
    }
    throw err;
  }

  const { allSucceeded } = await decrementStockForOrder(order);
  if (!allSucceeded) {
    // Payment is genuinely captured — we do not lie about that — but fulfillment
    // could not be fully completed. No fake refund, no automatic promise to the
    // customer: this only marks the order for manual review. See
    // decrementStockForOrder's comment and order.constants.js for the rationale.
    order.orderStatus = 'PAYMENT_REVIEW_REQUIRED';
  }
  await order.save();

  // The customer paid for the full order regardless of the fulfillment outcome
  // above, so the purchased items still leave their cart either way.
  await clearPurchasedCartItems(userId, order.items);

  return serializeOrder(order);
}

async function cancelOrder(userId, orderId, reason) {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.orderStatus === 'CANCELLED') {
    return serializeOrder(order);
  }

  // No Razorpay refund processing exists yet (a separate future phase), so a paid
  // order must never be cancellable — cancelling would silently strand the
  // customer's money with no refund and no order. This check runs before the
  // orderStatus check below on purpose: payment status is the hard safety gate,
  // regardless of what orderStatus the order happens to be in.
  if (order.paymentStatus === 'PAID') {
    throw new ApiError(
      409,
      'This order has already been paid and cannot be cancelled automatically. Refund processing is not available yet — please contact support.'
    );
  }

  if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.orderStatus)) {
    throw new ApiError(409, 'This order can no longer be cancelled');
  }

  // paymentStatus is guaranteed PENDING or FAILED here, so stock was never
  // decremented for this order (decrementStockForOrder only ever runs on the PAID
  // path in verifyPayment) — nothing to restock.
  order.orderStatus = 'CANCELLED';
  order.cancelledAt = new Date();
  order.cancelReason = reason || '';
  await order.save();

  return serializeOrder(order);
}

// The customer's own acknowledgement that they actually received their order —
// separate from (and gated on) every seller having already reported their own
// items DELIVERED. This is what actually finalizes orderStatus; a seller marking
// DELIVERED alone is only ever their side of the story until the customer agrees.
async function confirmDelivery(userId, orderId) {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  // Idempotent replay — a second click/request just returns the already-confirmed
  // order rather than erroring.
  if (order.deliveryConfirmedAt) {
    return serializeOrder(order);
  }

  if (order.paymentStatus !== 'PAID') {
    throw new ApiError(409, 'This order has not been paid for yet');
  }
  if (order.orderStatus === 'CANCELLED') {
    throw new ApiError(409, 'This order was cancelled');
  }

  const allItemsDelivered = order.items.every((item) => item.itemStatus === 'DELIVERED');
  if (!allItemsDelivered) {
    throw new ApiError(409, 'This order cannot be confirmed as delivered until every item has been marked delivered');
  }

  order.deliveryConfirmedAt = new Date();
  order.orderStatus = 'DELIVERED';
  await order.save();

  return serializeOrder(order);
}

async function getOrders(userId, { page, limit } = {}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find({ user: userId }).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Order.countDocuments({ user: userId }),
  ]);

  return {
    orders: orders.map(serializeOrderSummary),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

async function getOrderById(userId, orderId) {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  return serializeOrder(order);
}

function serializeOrderSummary(order) {
  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    totalAmount: order.totalAmount,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    // orderStatus above never moves when a seller updates their own item(s) — this
    // is what actually reflects that on the customer's own order list, not just
    // the detail page. A multi-vendor order can have several sellers at different
    // stages, so this is deduped across all items, not a single value.
    itemStatuses: [...new Set(order.items.map((item) => item.itemStatus))],
    deliveryConfirmedAt: order.deliveryConfirmedAt || null,
  };
}

// Explicit allowlist — never spread the raw document. Guarantees razorpaySignature
// (and any other internal-only field) can never leak into an API response. Shared
// by both the customer's own order detail (getOrderById) and the admin's
// (getAdminOrderById below) — this is the one place to add a field to make it show
// up in both. itemStatus is read-only here: only a seller can write it (see
// sellerOrder.service.js#updateSellerOrderItemStatus), this just surfaces the same
// value that was always being stored.
function serializeOrder(order) {
  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    items: order.items.map((item) => ({
      product: item.product,
      variantId: item.variantId,
      productName: item.productName,
      brandName: item.brandName,
      sku: item.sku,
      image: item.image,
      selectedAttributes: mapToObject(item.selectedAttributes),
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
      itemStatus: item.itemStatus,
    })),
    shippingAddress: order.shippingAddress,
    subtotal: order.subtotal,
    shippingAmount: order.shippingAmount,
    discountAmount: order.discountAmount,
    totalAmount: order.totalAmount,
    currency: order.currency,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    razorpayOrderId: order.razorpayOrderId || null,
    razorpayPaymentId: order.razorpayPaymentId || null,
    createdAt: order.createdAt,
    cancelledAt: order.cancelledAt || null,
    cancelReason: order.cancelReason || '',
    deliveryConfirmedAt: order.deliveryConfirmedAt || null,
  };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeAdminOrderSummary(order) {
  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    customerName: order.user?.name || 'Unknown',
    customerEmail: order.user?.email || '',
    totalAmount: order.totalAmount,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    createdAt: order.createdAt,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

// Platform-wide order listing (across all customers) — the customer-facing
// getOrders() above stays scoped to a single user; this is intentionally separate
// rather than a shared function with a bypassable "admin mode" flag.
async function getAdminOrders({ page, limit, search, orderStatus, paymentStatus, from, to } = {}) {
  const filter = {};
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }
  if (search) {
    filter.orderNumber = { $regex: escapeRegex(String(search)), $options: 'i' };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).populate('user', 'name email'),
    Order.countDocuments(filter),
  ]);

  return {
    orders: orders.map(serializeAdminOrderSummary),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  };
}

async function getAdminOrderById(orderId) {
  const order = await Order.findById(orderId).populate('user', 'name email phone');
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  return {
    ...serializeOrder(order),
    customer: {
      name: order.user?.name || '',
      email: order.user?.email || '',
      phone: order.user?.phone || '',
    },
  };
}

// Fulfillment-status transitions an admin can make. Deliberately narrow and
// separate from the customer-facing cancelOrder — this never touches
// payment/stock/refund state, and it enforces the exact same "a paid order can't
// be cancelled without real refund processing" rule the customer path enforces.
const ADMIN_SETTABLE_STATUSES = ['CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

async function updateOrderStatusByAdmin(orderId, nextStatus) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (!ADMIN_SETTABLE_STATUSES.includes(nextStatus)) {
    throw new ApiError(400, 'Invalid order status');
  }
  if (order.orderStatus === 'PAYMENT_REVIEW_REQUIRED') {
    throw new ApiError(409, 'This order requires manual payment/stock review before its status can be changed');
  }
  if (order.orderStatus === 'CANCELLED') {
    throw new ApiError(409, 'This order is already cancelled');
  }
  if (nextStatus === 'CANCELLED' && order.paymentStatus === 'PAID') {
    throw new ApiError(409, 'Paid orders cannot be cancelled here — refund processing is not implemented yet');
  }
  if (nextStatus !== 'CANCELLED' && order.paymentStatus !== 'PAID') {
    throw new ApiError(409, 'Only paid orders can be moved through fulfillment statuses');
  }

  order.orderStatus = nextStatus;
  if (nextStatus === 'CANCELLED') {
    order.cancelledAt = new Date();
    order.cancelReason = 'Cancelled by admin';
  }
  await order.save();
  return serializeOrder(order);
}

module.exports = {
  createPaymentOrder,
  verifyPayment,
  cancelOrder,
  confirmDelivery,
  getOrders,
  getOrderById,
  getAdminOrders,
  getAdminOrderById,
  updateOrderStatusByAdmin,
};
