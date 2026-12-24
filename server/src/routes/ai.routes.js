const express = require('express');
const { protect, authorize, optionalAuth } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { aiLimiter } = require('../middleware/rateLimiter.middleware');
const { productDescriptionSchema, shoppingAssistantSchema } = require('../validators/ai.validator');
const aiController = require('../controllers/ai.controller');

const router = express.Router();

router.post(
  '/product-description',
  protect,
  authorize('SELLER'),
  aiLimiter,
  validate(productDescriptionSchema),
  aiController.generateProductDescription
);
router.get('/review-summary/:productId', validateObjectIdParam('productId'), aiController.getReviewSummary);
router.post(
  '/assistant',
  aiLimiter,
  optionalAuth,
  validate(shoppingAssistantSchema),
  aiController.askShoppingAssistant
);

module.exports = router;
