const express = require('express');
const {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/category.controller');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { createCategorySchema, updateCategorySchema } = require('../validators/category.validator');
const { protect, authorize, optionalAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', optionalAuth, listCategories);
// :id accepts either a Mongo _id or a slug (see category.service.js#getCategoryById)
router.get('/:id', getCategory);
router.post('/', protect, authorize('ADMIN'), validate(createCategorySchema), createCategory);
router.patch(
  '/:id',
  protect,
  authorize('ADMIN'),
  validateObjectIdParam('id'),
  validate(updateCategorySchema),
  updateCategory
);
router.delete('/:id', protect, authorize('ADMIN'), validateObjectIdParam('id'), deleteCategory);

module.exports = router;
