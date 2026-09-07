const catchAsync = require('../utils/catchAsync');
const reviewService = require('../services/review.service');

const listReviews = catchAsync(async (req, res) => {
  const result = await reviewService.listSellerReviews(req.user, req.query);
  res.status(200).json({ success: true, message: 'Reviews fetched', data: result });
});

module.exports = { listReviews };
