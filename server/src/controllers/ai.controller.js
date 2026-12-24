const catchAsync = require('../utils/catchAsync');
const aiService = require('../services/ai.service');

const generateProductDescription = catchAsync(async (req, res) => {
  const result = await aiService.generateProductDescription(req.body);
  res.status(200).json({ success: true, message: 'Description generated', data: result });
});

const getReviewSummary = catchAsync(async (req, res) => {
  const result = await aiService.getReviewSummary(req.params.productId);
  res.status(200).json({ success: true, message: 'Review summary fetched', data: result });
});

const askShoppingAssistant = catchAsync(async (req, res) => {
  const result = await aiService.askShoppingAssistant(req.body.question, req.user, Boolean(req.headers.authorization));
  res.status(200).json({ success: true, message: 'Answer generated', data: result });
});

module.exports = { generateProductDescription, getReviewSummary, askShoppingAssistant };
