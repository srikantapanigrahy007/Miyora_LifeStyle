// PAYMENT_REVIEW_REQUIRED is an exceptional state: payment was verified and captured,
// but stock could not be fully decremented at fulfillment time (a narrow race — see
// order.service.js#decrementStockForOrder). It marks the order for manual review; it
// is never set by a customer action and is not auto-resolved by anything in this phase.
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

// Orders can only be self-cancelled by the customer while still PLACED — once a
// future seller/admin phase moves them to PACKED/SHIPPED/etc., cancellation becomes
// a seller/admin concern, not implemented here. A PAID order is never in this list —
// see order.service.js#cancelOrder, which rejects paid orders before this check even
// runs (no refund processing exists yet, so a paid order must not be cancellable).
const CUSTOMER_CANCELLABLE_STATUSES = ['PLACED'];

module.exports = { ORDER_STATUSES, PAYMENT_STATUSES, CUSTOMER_CANCELLABLE_STATUSES };
