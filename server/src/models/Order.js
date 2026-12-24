const mongoose = require('mongoose');
const { ORDER_STATUSES, PAYMENT_STATUSES, REFUND_STATUSES, RETURN_STATUSES } = require('../constants/order.constants');

// Historical snapshot — deliberately duplicates product/brand/price data so that
// future edits to the catalog (price changes, renames, deletions) never alter what
// a past order looked like at the moment it was placed.
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    productName: { type: String, required: true },
    brandName: { type: String, default: '' },
    sku: { type: String, default: '' },
    image: { type: String, default: '' },
    selectedAttributes: { type: Map, of: String, default: {} },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    // Additive, seller-scoped fulfillment sub-status — deliberately separate from
    // the order-level `orderStatus` below. A multi-vendor order can contain items
    // from several sellers; letting any one of them write the single shared
    // orderStatus would misrepresent the other sellers' items. Only a seller who
    // owns this specific item may set this field (see sellerOrder.service.js), and
    // it never feeds back into orderStatus — orderStatus remains the sole
    // customer/admin-facing authoritative status, controlled only by admin/system.
    itemStatus: { type: String, enum: ORDER_STATUSES, default: 'PLACED' },
    stockDeducted: { type: Boolean },
  },
  { _id: false }
);

// Also a snapshot — if the customer edits/deletes the source address later, this
// order's shipping address must stay exactly as it was when the order was placed.
const shippingAddressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String, default: '' },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: 'India' },
  },
  { _id: false }
);

const refundSchemaFields = {
  refundId: { type: String, default: '' },
  refundStatus: { type: String, enum: REFUND_STATUSES, default: 'NONE' },
  refundAmount: { type: Number, default: 0 },
  refundedAt: { type: Date, default: null },
};

const returnSchemaFields = {
  returnStatus: { type: String, enum: RETURN_STATUSES, default: 'NONE' },
  returnReason: { type: String, default: '' },
  returnRequestedAt: { type: Date, default: null },
  returnDecisionNote: { type: String, default: '' },
  returnDecidedAt: { type: Date, default: null },
  returnReceivedAt: { type: Date, default: null },
};

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: {
      type: [orderItemSchema],
      validate: { validator: (arr) => Array.isArray(arr) && arr.length > 0, message: 'Order must contain at least one item' },
    },
    shippingAddress: { type: shippingAddressSnapshotSchema, required: true },
    subtotal: { type: Number, required: true, min: 0 },
    shippingAmount: { type: Number, required: true, min: 0, default: 0 },
    discountAmount: { type: Number, required: true, min: 0, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    paymentMethod: { type: String, default: 'razorpay' },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'PENDING' },
    orderStatus: { type: String, enum: ORDER_STATUSES, default: 'PLACED' },
    razorpayOrderId: { type: String, unique: true, sparse: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    razorpaySignature: { type: String, select: false },
    // Guards against ever decrementing stock twice for the same order, independent
    // of the paymentStatus idempotency check in the service layer.
    stockDecremented: { type: Boolean, default: false },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, default: '' },
    // Set only by the customer themselves (see order.service.js#confirmDelivery),
    // never by a seller or admin — a seller marking every item DELIVERED is them
    // reporting what they did on their end; this is the customer independently
    // acknowledging they actually received it.
    deliveryConfirmedAt: { type: Date, default: null },
    ...refundSchemaFields,
    ...returnSchemaFields,
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ returnStatus: 1 });

module.exports = mongoose.model('Order', orderSchema);
