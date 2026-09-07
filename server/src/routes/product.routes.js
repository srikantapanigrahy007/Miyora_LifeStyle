const express = require('express');
const {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/product.controller');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { createProductSchema, updateProductSchema } = require('../validators/product.validator');
const { protect, authorize, optionalAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', optionalAuth, listProducts);
// :id accepts either a Mongo _id or a slug (see product.service.js#getProductById)
router.get('/:id', optionalAuth, getProduct);
router.post('/', protect, authorize('SELLER', 'ADMIN'), validate(createProductSchema), createProduct);
router.patch(
  '/:id',
  protect,
  authorize('SELLER', 'ADMIN'),
  validateObjectIdParam('id'),
  validate(updateProductSchema),
  updateProduct
);
router.delete('/:id', protect, authorize('SELLER', 'ADMIN'), validateObjectIdParam('id'), deleteProduct);

module.exports = router;
