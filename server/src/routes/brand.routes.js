const express = require('express');
const { listBrands, getBrand, createBrand, updateBrand, deleteBrand } = require('../controllers/brand.controller');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { createBrandSchema, updateBrandSchema } = require('../validators/brand.validator');
const { protect, authorize, optionalAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', optionalAuth, listBrands);
// :id accepts either a Mongo _id or a slug (see brand.service.js#getBrandById)
router.get('/:id', getBrand);
// SELLER may create a brand (e.g. while adding a product for a brand that isn't
// listed yet) — update/delete stay ADMIN-only below, since a brand is shared
// platform-wide data, not something one seller should be able to alter or remove
// once other sellers/products may already reference it.
router.post('/', protect, authorize('SELLER', 'ADMIN'), validate(createBrandSchema), createBrand);
router.patch(
  '/:id',
  protect,
  authorize('ADMIN'),
  validateObjectIdParam('id'),
  validate(updateBrandSchema),
  updateBrand
);
router.delete('/:id', protect, authorize('ADMIN'), validateObjectIdParam('id'), deleteBrand);

module.exports = router;
