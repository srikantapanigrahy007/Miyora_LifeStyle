const catchAsync = require('../utils/catchAsync');
const reviewService = require('../services/review.service');

const listReviews = catchAsync(async (req, res) => {
  const result = await reviewService.listAdminReviews(req.query);
  res.status(200).json({ success: true, message: 'Reviews fetched', data: result });
});

const approveReview = catchAsync(async (req, res) => {
  const review = await reviewService.approveReview(req.params.id);
  res.status(200).json({ success: true, message: 'Review approved', data: { review } });
});

const unapproveReview = catchAsync(async (req, res) => {
  const review = await reviewService.unapproveReview(req.params.id);
  res.status(200).json({ success: true, message: 'Review unapproved', data: { review } });
});

const deleteReview = catchAsync(async (req, res) => {
  await reviewService.adminDeleteReview(req.params.id);
  res.status(200).json({ success: true, message: 'Review deleted' });
});

module.exports = { listReviews, approveReview, unapproveReview, deleteReview };
