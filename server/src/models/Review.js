const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    // Order.js's orderItemSchema is declared with `{ _id: false }` — individual line
    // items never get a persisted _id, so there is nothing real for this to
    // reference today. Kept (nullable) only for forward-compatibility; eligibility
    // and verification are actually resolved by matching (order, product) against
    // order.items[].product — see review.service.js#findEligibleOrderForReview.
    orderItemId: { type: mongoose.Schema.Types.ObjectId, default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    // Only ever set true by review.service.js#createReview after a real PAID-order
    // match — never accepted from the client (validators/review.validator.js strips
    // it from the request body before it reaches the service layer).
    isVerifiedPurchase: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: true },
    isReported: { type: Boolean, default: false },
    reportCount: { type: Number, default: 0 },
    helpfulCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// One review per customer per product. Order items have no persisted _id (see
// orderItemId above), so a per-order-item uniqueness rule can't be enforced at the
// database level — per-product is the safe, addressable boundary the existing
// schema actually supports, and it also matches how most storefronts behave
// ("you already reviewed this product").
reviewSchema.index({ user: 1, product: 1 }, { unique: true });
// Primary public listing query: reviews for one product, approved only, newest first.
reviewSchema.index({ product: 1, isApproved: 1, createdAt: -1 });
// Admin moderation filters that aren't scoped to a single product.
reviewSchema.index({ isApproved: 1 });
reviewSchema.index({ isReported: 1 });
reviewSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
