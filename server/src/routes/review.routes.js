const express = require('express');
const reviewController = require('../controllers/review.controller');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { updateReviewSchema, reportReviewSchema } = require('../validators/review.validator');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Registered before /:reviewId so it can never be captured as a review id param.
router.get('/mine', protect, authorize('CUSTOMER'), reviewController.listMyReviews);

// Every route below requires authentication. Edit/helpful/report are CUSTOMER-only
// actions; delete additionally allows ADMIN (ownership vs. admin-bypass is enforced
// in review.service.js#deleteReview, same pattern as product.service.js's
// isAdmin/isOwner checks).
router.patch(
  '/:reviewId',
  protect,
  authorize('CUSTOMER'),
  validateObjectIdParam('reviewId'),
  validate(updateReviewSchema),
  reviewController.updateReview
);
router.delete(
  '/:reviewId',
  protect,
  authorize('CUSTOMER', 'ADMIN'),
  validateObjectIdParam('reviewId'),
  reviewController.deleteReview
);
router.post(
  '/:reviewId/helpful',
  protect,
  authorize('CUSTOMER'),
  validateObjectIdParam('reviewId'),
  reviewController.markHelpful
);
router.post(
  '/:reviewId/report',
  protect,
  authorize('CUSTOMER'),
  validateObjectIdParam('reviewId'),
  validate(reportReviewSchema),
  reviewController.reportReview
);

module.exports = router;
