const mongoose = require('mongoose');
const Review = require('../models/Review');
const ReviewHelpfulVote = require('../models/ReviewHelpfulVote');
const ReviewReport = require('../models/ReviewReport');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const isValidObjectId = require('../utils/isValidObjectId');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Explicit allowlist in both branches (populated or bare ObjectId) — guarantees a
// review response can never leak password/refreshTokenHash/googleId/phone/address/
// or anything else on User, regardless of what a future populate() call requests.
// `includeEmail` is only ever passed true for the admin surface (listAdminReviews/
// approveReview/unapproveReview populate 'name email' specifically for this) — public,
// seller, and owner-facing responses never populate email in the first place, so this
// stays absent there even if a caller forgot to pass the flag.
function serializeReviewer(user, { includeEmail = false } = {}) {
  if (!user) return null;
  if (user.name !== undefined) {
    const out = { _id: user._id, name: user.name, avatar: user.avatar?.url || '' };
    if (includeEmail && user.email !== undefined) {
      out.email = user.email;
    }
    return out;
  }
  return { _id: user };
}

function serializeReviewProduct(product) {
  if (!product) return null;
  if (product.name !== undefined) {
    return { _id: product._id, name: product.name, slug: product.slug, image: product.images?.[0]?.url || '' };
  }
  return { _id: product };
}

// `includeOwnerFields` adds the purchase-linkage fields (order/orderItemId) that are
// only meaningful to the review's own author or an admin — not part of the public
// per-product listing. `includeAdminFields` adds moderation-only counters.
function serializeReview(review, { includeOwnerFields = false, includeAdminFields = false } = {}) {
  const out = {
    _id: review._id,
    product: serializeReviewProduct(review.product),
    user: serializeReviewer(review.user, { includeEmail: includeAdminFields }),
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    isVerifiedPurchase: review.isVerifiedPurchase,
    isApproved: review.isApproved,
    isReported: review.isReported,
    helpfulCount: review.helpfulCount,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
  if (includeOwnerFields) {
    out.order = review.order;
    out.orderItemId = review.orderItemId;
  }
  if (includeAdminFields) {
    out.reportCount = review.reportCount;
  }
  return out;
}

// Recalculates Product.rating/reviewCount from scratch via aggregation rather than
// incrementing/decrementing counters on every mutation — a running counter can drift
// (a missed edge case in create/edit/delete/approve/unapprove would silently corrupt
// it forever), while a full recompute is always correct and, at review-collection
// scale, cheap. Called after every mutation that can change which reviews count
// toward a product's rating (create, rating edit, delete, approve, unapprove).
async function recalculateProductRating(productId) {
  const pid = new mongoose.Types.ObjectId(String(productId));
  const [summary] = await Review.aggregate([
    { $match: { product: pid, isApproved: true } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const rating = summary ? Math.round(summary.avgRating * 10) / 10 : 0;
  const reviewCount = summary ? summary.count : 0;
  await Product.updateOne({ _id: pid }, { $set: { rating, reviewCount } });
}

async function getRatingSummary(productId) {
  const pid = new mongoose.Types.ObjectId(String(productId));
  const [distribution, overall] = await Promise.all([
    Review.aggregate([
      { $match: { product: pid, isApproved: true } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: { product: pid, isApproved: true } },
      { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);

  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  distribution.forEach((bucket) => {
    ratingDistribution[bucket._id] = bucket.count;
  });

  const summary = overall[0];
  return {
    averageRating: summary ? Math.round(summary.avgRating * 10) / 10 : 0,
    reviewCount: summary ? summary.count : 0,
    ratingDistribution,
  };
}

// The entire "verified purchase" guarantee lives here: a review can only ever be
// created against a real Order that (1) belongs to the authenticated user,
// (2) is actually PAID, and (3) contains this exact product among its line items.
// Nothing about this is derived from the request body except an optional orderId
// hint, which is itself re-verified against the same three conditions rather than
// trusted.
async function findEligibleOrderForReview(userId, productId, requestedOrderId) {
  const baseFilter = { user: userId, paymentStatus: 'PAID', 'items.product': productId };

  if (requestedOrderId) {
    if (!isValidObjectId(requestedOrderId)) {
      throw new ApiError(400, 'Invalid orderId');
    }
    const order = await Order.findOne({ ...baseFilter, _id: requestedOrderId });
    if (!order) {
      throw new ApiError(403, 'You can only review a product from your own paid order that contains it');
    }
    return order;
  }

  const order = await Order.findOne(baseFilter).sort({ createdAt: -1 });
  if (!order) {
    throw new ApiError(403, 'You can only review a product after purchasing it in a paid order');
  }
  return order;
}

// Read-only wrapper around the exact same eligibility rule createReview enforces —
// invents no new logic, just answers "would a POST succeed" up front so the
// frontend can decide whether to show a Write/Edit-review affordance without
// resorting to any client-side guess (Phase 8B §6: "Do NOT create fake eligibility
// logic").
async function getReviewEligibility(productId, userId) {
  if (!isValidObjectId(productId)) {
    throw new ApiError(400, 'Invalid product id');
  }

  const existing = await Review.findOne({ user: userId, product: productId });
  if (existing) {
    return { canReview: false, alreadyReviewed: true, review: serializeReview(existing, { includeOwnerFields: true }) };
  }

  try {
    await findEligibleOrderForReview(userId, productId);
    return { canReview: true, alreadyReviewed: false, review: null };
  } catch (err) {
    return { canReview: false, alreadyReviewed: false, review: null };
  }
}

async function createReview(productId, userId, payload) {
  if (!isValidObjectId(productId)) {
    throw new ApiError(400, 'Invalid product id');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const existing = await Review.findOne({ user: userId, product: productId });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this product. Edit your existing review instead.');
  }

  const order = await findEligibleOrderForReview(userId, productId, payload.orderId);

  let review;
  try {
    review = await Review.create({
      user: userId,
      product: productId,
      order: order._id,
      orderItemId: null,
      rating: payload.rating,
      title: payload.title,
      comment: payload.comment,
      // Reachable only after findEligibleOrderForReview succeeded above — there is
      // no code path that sets this true without a real verified PAID order match.
      isVerifiedPurchase: true,
      isApproved: true,
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'You have already reviewed this product.');
    }
    throw err;
  }

  await recalculateProductRating(productId);
  return serializeReview(review, { includeOwnerFields: true });
}

async function listPublicReviews(productId, query = {}) {
  if (!isValidObjectId(productId)) {
    throw new ApiError(400, 'Invalid product id');
  }

  const { page, limit, sort, rating, verified } = query;
  const filter = { product: productId, isApproved: true };

  if (rating !== undefined) {
    const ratingNum = Number(rating);
    if (![1, 2, 3, 4, 5].includes(ratingNum)) {
      throw new ApiError(400, 'Invalid rating filter');
    }
    filter.rating = ratingNum;
  }
  if (verified === 'true') {
    filter.isVerifiedPurchase = true;
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    highest: { rating: -1, createdAt: -1 },
    lowest: { rating: 1, createdAt: -1 },
    helpful: { helpfulCount: -1, createdAt: -1 },
  };
  const sortBy = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [reviews, total, summary] = await Promise.all([
    Review.find(filter).sort(sortBy).skip(skip).limit(limitNum).populate('user', 'name avatar'),
    Review.countDocuments(filter),
    getRatingSummary(productId),
  ]);

  return {
    reviews: reviews.map((r) => serializeReview(r)),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
    summary,
  };
}

async function updateReview(reviewId, userId, payload) {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }
  if (String(review.user) !== String(userId)) {
    throw new ApiError(403, 'You can only edit your own review');
  }

  const ratingChanged = payload.rating !== undefined && payload.rating !== review.rating;
  if (payload.rating !== undefined) review.rating = payload.rating;
  if (payload.title !== undefined) review.title = payload.title;
  if (payload.comment !== undefined) review.comment = payload.comment;
  await review.save();

  if (ratingChanged) {
    await recalculateProductRating(review.product);
  }

  return serializeReview(review, { includeOwnerFields: true });
}

async function deleteReview(reviewId, requestingUser) {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  const isOwner = String(review.user) === String(requestingUser._id);
  const isAdmin = requestingUser.role === 'ADMIN';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this review');
  }

  const productId = review.product;
  await review.deleteOne();
  await Promise.all([
    ReviewHelpfulVote.deleteMany({ review: reviewId }),
    ReviewReport.deleteMany({ review: reviewId }),
  ]);
  await recalculateProductRating(productId);
}

// Idempotent by design: a second call from the same user never increments
// helpfulCount again. The unique (review, user) index on ReviewHelpfulVote is what
// actually enforces "only once" — the $inc only ever runs immediately after a vote
// row is successfully (newly) inserted, never on a client-supplied count.
async function markHelpful(reviewId, userId) {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  try {
    await ReviewHelpfulVote.create({ review: reviewId, user: userId });
  } catch (err) {
    if (err.code === 11000) {
      return { helpfulCount: review.helpfulCount, alreadyMarked: true };
    }
    throw err;
  }

  const updated = await Review.findByIdAndUpdate(reviewId, { $inc: { helpfulCount: 1 } }, { new: true });
  return { helpfulCount: updated.helpfulCount, alreadyMarked: false };
}

// Same idempotency shape as markHelpful, via ReviewReport's unique (review, user)
// index — but a repeat report is rejected outright (409) rather than silently
// no-op'd, since a distinct new "reason" is meaningful feedback a user might
// reasonably expect to register, and staying silent about it would be more
// confusing than telling them the review is already flagged.
async function reportReview(reviewId, userId, reason) {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  try {
    await ReviewReport.create({ review: reviewId, user: userId, reason });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'You have already reported this review');
    }
    throw err;
  }

  await Review.updateOne({ _id: reviewId }, { $inc: { reportCount: 1 }, $set: { isReported: true } });
  return { reported: true };
}

// The customer-facing "My Reviews" list (Phase 8B §12) — scoped to the requesting
// user only, same pagination shape as every other list in this service.
async function listMyReviews(userId, query = {}) {
  const { page, limit } = query;
  const filter = { user: userId };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [reviews, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).populate('product', 'name slug images'),
    Review.countDocuments(filter),
  ]);

  return {
    reviews: reviews.map((r) => serializeReview(r, { includeOwnerFields: true })),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  };
}

async function listAdminReviews(query = {}) {
  const { page, limit, search, rating, isApproved, isReported, sort } = query;
  const filter = {};

  if (rating !== undefined) {
    const ratingNum = Number(rating);
    if (![1, 2, 3, 4, 5].includes(ratingNum)) {
      throw new ApiError(400, 'Invalid rating filter');
    }
    filter.rating = ratingNum;
  }
  if (isApproved === 'true') filter.isApproved = true;
  if (isApproved === 'false') filter.isApproved = false;
  if (isReported === 'true') filter.isReported = true;
  if (isReported === 'false') filter.isReported = false;
  if (search) {
    const re = { $regex: escapeRegex(String(search)), $options: 'i' };
    filter.$or = [{ title: re }, { comment: re }];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    highest: { rating: -1 },
    lowest: { rating: 1 },
    mostHelpful: { helpfulCount: -1 },
    mostReported: { reportCount: -1 },
  };
  const sortBy = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum)
      .populate('user', 'name email')
      .populate('product', 'name slug'),
    Review.countDocuments(filter),
  ]);

  return {
    reviews: reviews.map((r) => serializeReview(r, { includeOwnerFields: true, includeAdminFields: true })),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  };
}

async function approveReview(reviewId) {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }
  review.isApproved = true;
  await review.save();
  await recalculateProductRating(review.product);
  return serializeReview(review, { includeOwnerFields: true, includeAdminFields: true });
}

async function unapproveReview(reviewId) {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }
  review.isApproved = false;
  await review.save();
  await recalculateProductRating(review.product);
  return serializeReview(review, { includeOwnerFields: true, includeAdminFields: true });
}

async function adminDeleteReview(reviewId) {
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }
  const productId = review.product;
  await review.deleteOne();
  await Promise.all([
    ReviewHelpfulVote.deleteMany({ review: reviewId }),
    ReviewReport.deleteMany({ review: reviewId }),
  ]);
  await recalculateProductRating(productId);
}

// Scoped strictly to products owned by the requesting seller — never trusts a
// client-supplied seller/product id, always derived from req.user._id. Sellers see
// every review on their own products (including unapproved/reported ones) since
// this is their own feedback, not the public storefront — but they get no
// moderation actions (no approve/unapprove/delete route exists for this role at all).
async function listSellerReviews(sellerUser, query = {}) {
  const { page, limit, rating, sort } = query;

  const productIds = await Product.find({ seller: sellerUser._id }).distinct('_id');
  const filter = { product: { $in: productIds } };

  if (rating !== undefined) {
    const ratingNum = Number(rating);
    if (![1, 2, 3, 4, 5].includes(ratingNum)) {
      throw new ApiError(400, 'Invalid rating filter');
    }
    filter.rating = ratingNum;
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    highest: { rating: -1 },
    lowest: { rating: 1 },
  };
  const sortBy = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [reviews, total] = await Promise.all([
    Review.find(filter).sort(sortBy).skip(skip).limit(limitNum).populate('user', 'name avatar').populate('product', 'name slug'),
    Review.countDocuments(filter),
  ]);

  return {
    reviews: reviews.map((r) => serializeReview(r)),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  };
}

module.exports = {
  createReview,
  getReviewEligibility,
  listPublicReviews,
  listMyReviews,
  updateReview,
  deleteReview,
  markHelpful,
  reportReview,
  listAdminReviews,
  approveReview,
  unapproveReview,
  adminDeleteReview,
  listSellerReviews,
};
