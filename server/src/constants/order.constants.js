// PAYMENT_REVIEW_REQUIRED is an exceptional state: payment was captured, but stock
// could not be fully decremented, or the order had already been cancelled. An admin
// resolves it with "Retry stock" or a refund (see order.service.js).
const ORDER_STATUSES = [
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'PAYMENT_REVIEW_REQUIRED',
];
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];

// Orders can only be self-cancelled by the customer while still PLACED. A PAID order
// is cancelled through order.service.js#refundOrder instead, which also requires
// every item to still be PLACED.
const CUSTOMER_CANCELLABLE_STATUSES = ['PLACED'];

const REFUND_STATUSES = ['NONE', 'PROCESSING', 'PROCESSED', 'FAILED'];
const RETURN_STATUSES = ['NONE', 'REQUESTED', 'APPROVED', 'REJECTED', 'RECEIVED'];
const RETURN_WINDOW_DAYS = 7;

const ORDER_STATUS_FLOW = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const ITEM_STATUS_FLOW = ['PLACED', 'PACKED', 'SHIPPED', 'DELIVERED'];

module.exports = {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  CUSTOMER_CANCELLABLE_STATUSES,
  REFUND_STATUSES,
  RETURN_STATUSES,
  RETURN_WINDOW_DAYS,
  ORDER_STATUS_FLOW,
  ITEM_STATUS_FLOW,
};
