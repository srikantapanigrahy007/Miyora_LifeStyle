const express = require('express');
const { protect, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');

const dashboardController = require('../controllers/adminDashboard.controller');
const adminUserController = require('../controllers/adminUser.controller');
const adminInventoryController = require('../controllers/adminInventory.controller');
const adminOrderController = require('../controllers/adminOrder.controller');
const adminReviewController = require('../controllers/adminReview.controller');

const {
  updateUserStatusSchema,
  updateUserRoleSchema,
  rejectSellerApplicationSchema,
} = require('../validators/adminUser.validator');
const { updateInventorySchema } = require('../validators/inventory.validator');
const { updateOrderStatusSchema, decideReturnSchema } = require('../validators/order.validator');

const router = express.Router();

// Every route below is ADMIN-only. Category/Brand/Product management deliberately
// has NO routes here — those resources already have full ADMIN-authorized CRUD on
// their existing public routers (server/src/routes/{category,brand,product}.routes.js),
// including `includeInactive=true` support and admin-only fields like isFeatured/
// seller reassignment — duplicating that surface here would violate the existing
// architecture rather than reuse it. The admin frontend calls those routes directly.
router.use(protect, authorize('ADMIN'));

router.get('/dashboard', dashboardController.getDashboard);

router.get('/users', adminUserController.listUsers);
router.get('/users/:id', validateObjectIdParam('id'), adminUserController.getUser);
router.patch(
  '/users/:id/status',
  validateObjectIdParam('id'),
  validate(updateUserStatusSchema),
  adminUserController.updateStatus
);
router.patch(
  '/users/:id/role',
  validateObjectIdParam('id'),
  validate(updateUserRoleSchema),
  adminUserController.updateRole
);

router.get('/sellers', adminUserController.listSellers);

router.get('/seller-applications', adminUserController.listSellerApplications);
router.patch(
  '/seller-applications/:id/approve',
  validateObjectIdParam('id'),
  adminUserController.approveSellerApplication
);
router.patch(
  '/seller-applications/:id/reject',
  validateObjectIdParam('id'),
  validate(rejectSellerApplicationSchema),
  adminUserController.rejectSellerApplication
);

router.get('/inventory', adminInventoryController.listInventory);
router.patch(
  '/inventory/:productId',
  validateObjectIdParam('productId'),
  validate(updateInventorySchema),
  adminInventoryController.updateStock
);

router.get('/orders', adminOrderController.listOrders);
router.get('/orders/:id', validateObjectIdParam('id'), adminOrderController.getOrder);
router.patch(
  '/orders/:id/status',
  validateObjectIdParam('id'),
  validate(updateOrderStatusSchema),
  adminOrderController.updateStatus
);
router.post('/orders/:id/retry-stock', validateObjectIdParam('id'), adminOrderController.retryStock);
router.post('/orders/:id/refund', validateObjectIdParam('id'), adminOrderController.refund);
router.post('/orders/:id/refund-status', validateObjectIdParam('id'), adminOrderController.syncRefund);
router.patch(
  '/orders/:id/return',
  validateObjectIdParam('id'),
  validate(decideReturnSchema),
  adminOrderController.decideReturn
);
router.post('/orders/:id/return-received', validateObjectIdParam('id'), adminOrderController.markReturnReceived);

router.get('/reviews', adminReviewController.listReviews);
router.patch('/reviews/:id/approve', validateObjectIdParam('id'), adminReviewController.approveReview);
router.patch('/reviews/:id/unapprove', validateObjectIdParam('id'), adminReviewController.unapproveReview);
router.delete('/reviews/:id', validateObjectIdParam('id'), adminReviewController.deleteReview);

module.exports = router;
