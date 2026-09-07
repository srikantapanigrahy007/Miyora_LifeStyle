const express = require('express');
const { listWishlist, addProduct, removeProduct, clearWishlist } = require('../controllers/wishlist.controller');
const validateObjectIdParam = require('../middleware/validateObjectId.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Wishlist is a CUSTOMER-only concept — SELLER/ADMIN accounts don't inherit it just by
// being authenticated.
router.use(protect, authorize('CUSTOMER'));

router.get('/', listWishlist);
router.post('/:productId', validateObjectIdParam('productId'), addProduct);
router.delete('/:productId', validateObjectIdParam('productId'), removeProduct);
router.delete('/', clearWishlist);

module.exports = router;
