const express = require('express');
const reviewController = require('../controllers/review.controller');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { createReviewSchema } = require('../validators/review.validator');
const { protect, authorize } = require('../middleware/auth.middleware');

// mergeParams — mounted at /products/:productId/reviews in routes/index.js and
// needs req.params.productId from the parent path.
const router = express.Router({ mergeParams: true });

router.get('/', validateObjectIdParam('productId'), reviewController.listProductReviews);
router.get(
  '/eligibility',
  protect,
  authorize('CUSTOMER'),
  validateObjectIdParam('productId'),
  reviewController.getEligibility
);
router.post(
  '/',
  protect,
  authorize('CUSTOMER'),
  validateObjectIdParam('productId'),
  validate(createReviewSchema),
  reviewController.createReview
);

module.exports = router;
