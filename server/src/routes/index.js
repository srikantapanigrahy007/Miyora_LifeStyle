const express = require('express');
const authRoutes = require('./auth.routes');
const categoryRoutes = require('./category.routes');
const brandRoutes = require('./brand.routes');
const productRoutes = require('./product.routes');
const productReviewRoutes = require('./productReview.routes');
const reviewRoutes = require('./review.routes');
const cartRoutes = require('./cart.routes');
const wishlistRoutes = require('./wishlist.routes');
const addressRoutes = require('./address.routes');
const orderRoutes = require('./order.routes');
const adminRoutes = require('./admin.routes');
const sellerRoutes = require('./seller.routes');
const aiRoutes = require('./ai.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/brands', brandRoutes);
// Registered before /products so its two extra path segments (:productId/reviews)
// are unambiguous — productRoutes' own /:id pattern only ever matches one segment
// and would never swallow this anyway, but this keeps the more specific route first.
router.use('/products/:productId/reviews', productReviewRoutes);
router.use('/products', productRoutes);
router.use('/reviews', reviewRoutes);
router.use('/cart', cartRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/addresses', addressRoutes);
router.use('/orders', orderRoutes);
router.use('/admin', adminRoutes);
router.use('/seller', sellerRoutes);
router.use('/ai', aiRoutes);

module.exports = router;
