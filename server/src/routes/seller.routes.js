const express = require('express');
const { protect, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');

const sellerDashboardController = require('../controllers/sellerDashboard.controller');
const sellerProductController = require('../controllers/sellerProduct.controller');
const sellerInventoryController = require('../controllers/sellerInventory.controller');
const sellerOrderController = require('../controllers/sellerOrder.controller');
const sellerReviewController = require('../controllers/sellerReview.controller');

const { createProductSchema, updateProductSchema, updateProductStatusSchema } = require('../validators/product.validator');
const { updateInventorySchema } = require('../validators/inventory.validator');
const { updateSellerOrderItemStatusSchema } = require('../validators/sellerOrder.validator');

const router = express.Router();

// SELLER-only. Admin already has full cross-seller visibility via the existing
// /api/v1/admin/* routes (Phase 6) — these routes are not also opened to ADMIN, to
// avoid two separate code paths claiming authority over the same seller-scoped data.
router.use(protect, authorize('SELLER'));

router.get('/dashboard', sellerDashboardController.getDashboard);

router.get('/products', sellerProductController.listProducts);
router.post('/products', validate(createProductSchema), sellerProductController.createProduct);
router.get('/products/:id', validateObjectIdParam('id'), sellerProductController.getProduct);
router.patch('/products/:id', validateObjectIdParam('id'), validate(updateProductSchema), sellerProductController.updateProduct);
router.patch(
  '/products/:id/status',
  validateObjectIdParam('id'),
  validate(updateProductStatusSchema),
  sellerProductController.updateStatus
);

router.get('/inventory', sellerInventoryController.listInventory);
router.patch(
  '/inventory/:productId',
  validateObjectIdParam('productId'),
  validate(updateInventorySchema),
  sellerInventoryController.updateStock
);

router.get('/orders', sellerOrderController.listOrders);
router.get('/orders/:id', validateObjectIdParam('id'), sellerOrderController.getOrder);
router.patch(
  '/orders/:id/status',
  validateObjectIdParam('id'),
  validate(updateSellerOrderItemStatusSchema),
  sellerOrderController.updateStatus
);

router.get('/reviews', sellerReviewController.listReviews);

module.exports = router;
