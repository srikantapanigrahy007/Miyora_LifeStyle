const express = require('express');
const {
  listOrders,
  getOrder,
  createPayment,
  verifyPayment,
  cancelOrder,
  confirmDelivery,
  requestReturn,
} = require('../controllers/order.controller');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const {
  createPaymentSchema,
  verifyPaymentSchema,
  cancelOrderSchema,
  requestReturnSchema,
} = require('../validators/order.validator');
const { protect, authorize } = require('../middleware/auth.middleware');
const { authLimiter } = require('../middleware/rateLimiter.middleware');

const router = express.Router();

// Orders are a CUSTOMER-only concept, same as cart/wishlist — SELLER/ADMIN order
// management is a separate future phase.
router.use(protect, authorize('CUSTOMER'));

// Literal routes registered before the /:id param route to avoid any ambiguity.
router.post('/payment/create', authLimiter, validate(createPaymentSchema), createPayment);
router.post('/payment/verify', authLimiter, validate(verifyPaymentSchema), verifyPayment);

router.get('/', listOrders);
router.get('/:id', validateObjectIdParam('id'), getOrder);
router.post('/:id/cancel', validateObjectIdParam('id'), validate(cancelOrderSchema), cancelOrder);
router.post('/:id/confirm-delivery', validateObjectIdParam('id'), confirmDelivery);
router.post('/:id/return', validateObjectIdParam('id'), validate(requestReturnSchema), requestReturn);

module.exports = router;
