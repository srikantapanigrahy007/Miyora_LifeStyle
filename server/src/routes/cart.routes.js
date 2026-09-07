const express = require('express');
const { getCart, addItem, updateItem, removeItem, clearCart } = require('../controllers/cart.controller');
const validate = require('../middleware/validate.middleware');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { addCartItemSchema, updateCartItemSchema } = require('../validators/cart.validator');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Cart is a CUSTOMER-only concept — SELLER/ADMIN accounts don't inherit it just by
// being authenticated.
router.use(protect, authorize('CUSTOMER'));

router.get('/', getCart);
router.post('/items', validate(addCartItemSchema), addItem);
router.patch('/items/:itemId', validateObjectIdParam('itemId'), validate(updateCartItemSchema), updateItem);
router.delete('/items/:itemId', validateObjectIdParam('itemId'), removeItem);
router.delete('/', clearCart);

module.exports = router;
