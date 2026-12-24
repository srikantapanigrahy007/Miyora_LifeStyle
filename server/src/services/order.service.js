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
const {
  CUSTOMER_CANCELLABLE_STATUSES,
  RETURN_WINDOW_DAYS,
  ORDER_STATUS_FLOW,
} = require('../constants/order.constants');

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
      stockDeducted: false,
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
// replica set). Each line item is claimed on the order first (stockDeducted false ->
// true) and only then decremented with its own stock-guarded $inc, so two concurrent
// callers can never deduct the same item twice. If the product is short, the claim
// is released again so "Retry stock" can try that item later.
async function deductItemStock(order, index) {
  const item = order.items[index];
  const path = `items.${index}.stockDeducted`;
  const claim = await Order.updateOne({ _id: order._id, [path]: { $ne: true } }, { $set: { [path]: true } });
  if (claim.modifiedCount === 0) return true;

  const ok = item.variantId
    ? await decrementVariantStock(item.product, item.variantId, item.quantity)
    : await decrementBaseStock(item.product, item.quantity);
  if (!ok) {
    await Order.updateOne({ _id: order._id }, { $set: { [path]: false } });
    logger.warn(`Stock short for order ${order.orderNumber}: product ${item.product} requested ${item.quantity}`);
  }
  return ok;
}

async function deductStockForOrder(order) {
  const shortItems = [];
  for (let index = 0; index < order.items.length; index += 1) {
    const ok = await deductItemStock(order, index);
    if (!ok) shortItems.push(order.items[index]);
  }
  const allSucceeded = shortItems.length === 0;
  await Order.updateOne({ _id: order._id }, { $set: { stockDecremented: allSucceeded } });
  return { allSucceeded, shortItems };
}

async function restockItem(order, index) {
  const item = order.items[index];
  const path = `items.${index}.stockDeducted`;
  const claim = await Order.updateOne(
    {
      _id: order._id,
      $or: [{ [path]: true }, { [path]: { $exists: false }, stockDecremented: true }],
    },
    { $set: { [path]: false } }
  );
  if (claim.modifiedCount === 0) return;

  if (item.variantId) {
    await Product.updateOne(
      { _id: item.product, 'variants._id': item.variantId },
      { $inc: { 'variants.$.stock': item.quantity, stock: item.quantity } }
    );
  } else {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
  }
}

async function restockOrder(order) {
  for (let index = 0; index < order.items.length; index += 1) {
    await restockItem(order, index);
  }
  await Order.updateOne({ _id: order._id }, { $set: { stockDecremented: false } });
}

async function clearPurchasedCartItems(userId, orderItems) {
  const pullConditions = orderItems.map((item) => ({
    product: item.product,
    variantId: item.variantId || null,
  }));
  await Cart.updateOne({ user: userId }, { $pull: { items: { $or: pullConditions } } });
}

async function markOrderPaid(orderId, paymentDetails) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $in: ['PENDING', 'FAILED'] } },
    { $set: { ...paymentDetails, paymentStatus: 'PAID' } },
    { returnDocument: 'after' }
  );
  if (!order) return null;

  if (order.orderStatus === 'CANCELLED') {
    return Order.findByIdAndUpdate(
      order._id,
      { $set: { orderStatus: 'PAYMENT_REVIEW_REQUIRED' } },
      { returnDocument: 'after' }
    );
  }

  const { allSucceeded } = await deductStockForOrder(order);
  const updated = await Order.findByIdAndUpdate(
    order._id,
    { $set: { orderStatus: allSucceeded ? 'CONFIRMED' : 'PAYMENT_REVIEW_REQUIRED' } },
    { returnDocument: 'after' }
  );
  await clearPurchasedCartItems(order.user, order.items);

  return updated;
}

async function verifyPayment(userId, { razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const order = await Order.findOne({ razorpayOrderId, user: userId });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (['PAID', 'REFUNDED'].includes(order.paymentStatus)) {
    return serializeOrder(order);
  }

  if (!env.razorpay.keySecret) {
    throw new ApiError(500, 'Payments are not configured on this server');
  }

  if (!isValidSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    await Order.updateOne({ _id: order._id, paymentStatus: { $ne: 'PAID' } }, { $set: { paymentStatus: 'FAILED' } });
    throw new ApiError(400, 'Payment verification failed');
  }

  const paid = await markOrderPaid(order._id, { razorpayPaymentId, razorpaySignature });
  return serializeOrder(paid || (await Order.findById(order._id)));
}

async function handleCapturedPayment({ order_id: razorpayOrderId, id: razorpayPaymentId, amount }) {
  const order = await Order.findOne({ razorpayOrderId });
  if (!order) return;
  if (amount !== Math.round(order.totalAmount * 100)) {
    logger.warn(`Webhook amount mismatch for order ${order.orderNumber}`);
    return;
  }
  await markOrderPaid(order._id, { razorpayPaymentId });
}

async function handleRefundEvent(event, { id: refundId, payment_id: razorpayPaymentId, amount }) {
  if (event === 'refund.processed') {
    await Order.updateOne(
      { razorpayPaymentId, refundStatus: { $ne: 'PROCESSED' } },
      {
        $set: {
          refundId,
          refundAmount: amount / 100,
          refundStatus: 'PROCESSED',
          paymentStatus: 'REFUNDED',
          refundedAt: new Date(),
        },
      }
    );
  }
  if (event === 'refund.failed') {
    await Order.updateOne({ razorpayPaymentId, refundStatus: 'PROCESSING' }, { $set: { refundId, refundStatus: 'FAILED' } });
  }
}

function getRefundStatusFields(refund) {
  if (refund.status === 'processed') {
    return { refundStatus: 'PROCESSED', paymentStatus: 'REFUNDED', refundedAt: new Date() };
  }
  if (refund.status === 'failed') {
    return { refundStatus: 'FAILED' };
  }
  return { refundStatus: 'PROCESSING' };
}

const NOT_REFUNDED_YET = { $nin: ['PROCESSING', 'PROCESSED'] };
const ALL_ITEMS_PLACED = { $not: { $elemMatch: { itemStatus: { $ne: 'PLACED' } } } };

function buildRefundClaim(orderId, mode, options) {
  const now = new Date();
  const cancelFields = {
    orderStatus: 'CANCELLED',
    cancelledAt: now,
    cancelReason: options.reason || '',
    'items.$[].itemStatus': 'CANCELLED',
  };

  if (mode === 'CUSTOMER_CANCEL') {
    return {
      filter: {
        _id: orderId,
        user: options.userId,
        paymentStatus: 'PAID',
        refundStatus: NOT_REFUNDED_YET,
        orderStatus: { $in: ['PLACED', 'CONFIRMED'] },
        items: ALL_ITEMS_PLACED,
      },
      update: { ...cancelFields, refundStatus: 'PROCESSING' },
    };
  }
  if (mode === 'ADMIN_REVIEW') {
    return {
      filter: {
        _id: orderId,
        paymentStatus: 'PAID',
        refundStatus: NOT_REFUNDED_YET,
        orderStatus: 'PAYMENT_REVIEW_REQUIRED',
      },
      update: {
        ...cancelFields,
        cancelReason: options.reason || 'Refunded by admin after payment review',
        refundStatus: 'PROCESSING',
      },
    };
  }
  if (mode === 'RETURN') {
    return {
      filter: { _id: orderId, paymentStatus: 'PAID', refundStatus: NOT_REFUNDED_YET, returnStatus: 'APPROVED' },
      update: { returnStatus: 'RECEIVED', returnReceivedAt: now, refundStatus: 'PROCESSING' },
    };
  }
  return {
    filter: { _id: orderId, paymentStatus: 'PAID', refundStatus: 'FAILED' },
    update: { refundStatus: 'PROCESSING' },
  };
}

// The one refund path for customer cancellation, admin payment review, returns and
// retries. The atomic claim (refundStatus not PROCESSING/PROCESSED) means two clicks
// can never both reach Razorpay; Razorpay itself also rejects refunding more than
// the captured amount.
async function refundOrder(orderId, mode, options = {}) {
  const { filter, update } = buildRefundClaim(orderId, mode, options);
  const order = await Order.findOneAndUpdate(filter, { $set: update }, { returnDocument: 'after' });
  if (!order) return null;

  await restockOrder(order);

  let fields;
  try {
    const refund = await getRazorpayClient().payments.refund(order.razorpayPaymentId, {
      amount: Math.round(order.totalAmount * 100),
      speed: 'normal',
      notes: { orderNumber: order.orderNumber },
    });
    fields = { refundId: refund.id, refundAmount: refund.amount / 100, ...getRefundStatusFields(refund) };
  } catch (err) {
    logger.error(`Refund failed for order ${order.orderNumber}:`, { statusCode: err.statusCode, error: err.error });
    fields = { refundStatus: 'FAILED' };
  }

  return Order.findByIdAndUpdate(order._id, { $set: fields }, { returnDocument: 'after' });
}

async function cancelOrder(userId, orderId, reason) {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.orderStatus === 'CANCELLED') {
    return serializeOrder(order);
  }

  if (order.paymentStatus === 'PAID') {
    const refunded = await refundOrder(order._id, 'CUSTOMER_CANCEL', {
      userId,
      reason: reason || 'Cancelled by customer',
    });
    if (refunded) return serializeOrder(refunded);

    const latest = await Order.findById(order._id);
    if (latest.orderStatus === 'CANCELLED') return serializeOrder(latest);
    throw new ApiError(
      409,
      'This order can no longer be cancelled because some items have already been packed or shipped. You can request a return after delivery.'
    );
  }

  if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.orderStatus)) {
    throw new ApiError(409, 'This order can no longer be cancelled');
  }

  // paymentStatus is guaranteed PENDING or FAILED here, so stock was never
  // decremented for this order — nothing to restock.
  order.orderStatus = 'CANCELLED';
  order.cancelledAt = new Date();
  order.cancelReason = reason || '';
  await order.save();

  return serializeOrder(order);
}

async function requestReturn(userId, orderId, reason) {
  const windowStart = new Date(Date.now() - RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      user: userId,
      paymentStatus: 'PAID',
      deliveryConfirmedAt: { $gte: windowStart },
      returnStatus: { $nin: ['REQUESTED', 'APPROVED', 'REJECTED', 'RECEIVED'] },
    },
    { $set: { returnStatus: 'REQUESTED', returnReason: reason, returnRequestedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (order) return serializeOrder(order);

  const existing = await Order.findOne({ _id: orderId, user: userId });
  if (!existing) {
    throw new ApiError(404, 'Order not found');
  }
  if (existing.returnStatus && existing.returnStatus !== 'NONE') {
    throw new ApiError(409, 'A return has already been requested for this order');
  }
  if (!existing.deliveryConfirmedAt) {
    throw new ApiError(409, 'You can request a return only after confirming delivery');
  }
  throw new ApiError(409, `The ${RETURN_WINDOW_DAYS}-day return window for this order has ended`);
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
    refundStatus: order.refundStatus || 'NONE',
    returnStatus: order.returnStatus || 'NONE',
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
      stockDeducted: item.stockDeducted === true,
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
    refundId: order.refundId || '',
    refundStatus: order.refundStatus || 'NONE',
    refundAmount: order.refundAmount || 0,
    refundedAt: order.refundedAt || null,
    returnStatus: order.returnStatus || 'NONE',
    returnReason: order.returnReason || '',
    returnRequestedAt: order.returnRequestedAt || null,
    returnDecisionNote: order.returnDecisionNote || '',
    returnDecidedAt: order.returnDecidedAt || null,
    returnReceivedAt: order.returnReceivedAt || null,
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
    refundStatus: order.refundStatus || 'NONE',
    returnStatus: order.returnStatus || 'NONE',
    createdAt: order.createdAt,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

// Platform-wide order listing (across all customers) — the customer-facing
// getOrders() above stays scoped to a single user; this is intentionally separate
// rather than a shared function with a bypassable "admin mode" flag.
async function getAdminOrders({ page, limit, search, orderStatus, paymentStatus, returnStatus, refundStatus, from, to } = {}) {
  const filter = {};
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (returnStatus) filter.returnStatus = returnStatus;
  if (refundStatus) filter.refundStatus = refundStatus;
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

// Fulfillment-status transitions an admin can make. Statuses only move forward along
// ORDER_STATUS_FLOW (skipping ahead is fine). Cancelling a paid order goes through
// refundOrder instead, so this never touches payment, stock or refund state.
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
    throw new ApiError(409, 'Paid orders are cancelled by the customer with an automatic refund, or refunded from payment review');
  }
  if (nextStatus !== 'CANCELLED' && order.paymentStatus !== 'PAID') {
    throw new ApiError(409, 'Only paid orders can be moved through fulfillment statuses');
  }
  if (
    nextStatus !== 'CANCELLED' &&
    ORDER_STATUS_FLOW.indexOf(nextStatus) <= ORDER_STATUS_FLOW.indexOf(order.orderStatus)
  ) {
    throw new ApiError(
      409,
      `Order status can only move forward. It is already ${order.orderStatus.replace(/_/g, ' ')}.`
    );
  }

  const update = { orderStatus: nextStatus };
  if (nextStatus === 'CANCELLED') {
    update.cancelledAt = new Date();
    update.cancelReason = 'Cancelled by admin';
  }
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, orderStatus: order.orderStatus, paymentStatus: order.paymentStatus },
    { $set: update },
    { returnDocument: 'after' }
  );
  if (!updated) {
    throw new ApiError(409, 'This order was changed by someone else. Please refresh and try again.');
  }
  return serializeOrder(updated);
}

async function retryStockByAdmin(orderId) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  if (order.orderStatus !== 'PAYMENT_REVIEW_REQUIRED') {
    throw new ApiError(409, 'Retry stock is only available for orders in payment review');
  }
  if (order.cancelledAt) {
    throw new ApiError(409, 'This order was cancelled before the payment arrived. Refund it instead.');
  }
  if (order.items.some((item) => typeof item.stockDeducted !== 'boolean')) {
    throw new ApiError(409, 'This order was placed before per-item stock tracking existed. Please resolve it manually.');
  }

  const { allSucceeded, shortItems } = await deductStockForOrder(order);
  const updated = allSucceeded
    ? await Order.findOneAndUpdate(
        { _id: order._id, orderStatus: 'PAYMENT_REVIEW_REQUIRED' },
        { $set: { orderStatus: 'CONFIRMED' } },
        { returnDocument: 'after' }
      )
    : null;

  return {
    order: serializeOrder(updated || (await Order.findById(order._id))),
    shortItems: shortItems.map((item) => ({ productName: item.productName, sku: item.sku, quantity: item.quantity })),
  };
}

async function refundOrderByAdmin(orderId) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  if (order.paymentStatus !== 'PAID') {
    throw new ApiError(409, 'Only paid orders can be refunded');
  }

  let mode = null;
  if (order.refundStatus === 'FAILED') mode = 'RETRY';
  else if (order.orderStatus === 'PAYMENT_REVIEW_REQUIRED') mode = 'ADMIN_REVIEW';
  if (!mode) {
    throw new ApiError(409, 'A refund is only available for orders in payment review or with a failed refund');
  }

  const refunded = await refundOrder(order._id, mode);
  if (!refunded) {
    throw new ApiError(409, 'A refund for this order is already in progress');
  }
  return serializeOrder(refunded);
}

async function syncRefundStatusByAdmin(orderId) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  if (order.refundStatus !== 'PROCESSING' || !order.refundId) {
    throw new ApiError(409, 'There is no refund in progress for this order');
  }

  let refund;
  try {
    refund = await getRazorpayClient().payments.fetchRefund(order.razorpayPaymentId, order.refundId);
  } catch (err) {
    logger.error(`Refund status check failed for order ${order.orderNumber}:`, { statusCode: err.statusCode, error: err.error });
    throw new ApiError(502, 'Could not reach Razorpay. Please try again.');
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, refundStatus: 'PROCESSING' },
    { $set: getRefundStatusFields(refund) },
    { returnDocument: 'after' }
  );
  return serializeOrder(updated || (await Order.findById(order._id)));
}

async function decideReturnByAdmin(orderId, { decision, note }) {
  const nextStatus = decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
  const updated = await Order.findOneAndUpdate(
    { _id: orderId, returnStatus: 'REQUESTED' },
    { $set: { returnStatus: nextStatus, returnDecisionNote: note || '', returnDecidedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (updated) return serializeOrder(updated);

  const existing = await Order.findById(orderId);
  if (!existing) {
    throw new ApiError(404, 'Order not found');
  }
  throw new ApiError(409, 'There is no pending return request for this order');
}

async function markReturnReceivedByAdmin(orderId) {
  const refunded = await refundOrder(orderId, 'RETURN');
  if (refunded) return serializeOrder(refunded);

  const existing = await Order.findById(orderId);
  if (!existing) {
    throw new ApiError(404, 'Order not found');
  }
  throw new ApiError(409, 'Only an approved return can be marked as received');
}

module.exports = {
  createPaymentOrder,
  verifyPayment,
  handleCapturedPayment,
  handleRefundEvent,
  markOrderPaid,
  cancelOrder,
  requestReturn,
  confirmDelivery,
  getOrders,
  getOrderById,
  getAdminOrders,
  getAdminOrderById,
  updateOrderStatusByAdmin,
  retryStockByAdmin,
  refundOrderByAdmin,
  syncRefundStatusByAdmin,
  decideReturnByAdmin,
  markReturnReceivedByAdmin,
};
