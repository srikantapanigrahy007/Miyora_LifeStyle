const catchAsync = require('../utils/catchAsync');
const reviewService = require('../services/review.service');

const listProductReviews = catchAsync(async (req, res) => {
  const result = await reviewService.listPublicReviews(req.params.productId, req.query);
  res.status(200).json({ success: true, message: 'Reviews fetched', data: result });
});

const createReview = catchAsync(async (req, res) => {
  const review = await reviewService.createReview(req.params.productId, req.user._id, req.body);
  res.status(201).json({ success: true, message: 'Review created', data: { review } });
});

const getEligibility = catchAsync(async (req, res) => {
  const result = await reviewService.getReviewEligibility(req.params.productId, req.user._id);
  res.status(200).json({ success: true, message: 'Eligibility checked', data: result });
});

const listMyReviews = catchAsync(async (req, res) => {
  const result = await reviewService.listMyReviews(req.user._id, req.query);
  res.status(200).json({ success: true, message: 'Reviews fetched', data: result });
});

const updateReview = catchAsync(async (req, res) => {
  const review = await reviewService.updateReview(req.params.reviewId, req.user._id, req.body);
  res.status(200).json({ success: true, message: 'Review updated', data: { review } });
});

const deleteReview = catchAsync(async (req, res) => {
  await reviewService.deleteReview(req.params.reviewId, req.user);
  res.status(200).json({ success: true, message: 'Review deleted' });
});

const markHelpful = catchAsync(async (req, res) => {
  const result = await reviewService.markHelpful(req.params.reviewId, req.user._id);
  res
    .status(200)
    .json({ success: true, message: result.alreadyMarked ? 'Already marked helpful' : 'Marked helpful', data: result });
});

const reportReview = catchAsync(async (req, res) => {
  const result = await reviewService.reportReview(req.params.reviewId, req.user._id, req.body.reason);
  res.status(200).json({ success: true, message: 'Review reported', data: result });
});

module.exports = {
  listProductReviews,
  createReview,
  getEligibility,
  listMyReviews,
  updateReview,
  deleteReview,
  markHelpful,
  reportReview,
};
