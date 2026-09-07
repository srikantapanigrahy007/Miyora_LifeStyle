const { z } = require('zod');
const { objectIdSchema } = require('./common.validator');
const { REPORT_REASONS } = require('../constants/review.constants');

// Zod's default z.object() strips any key not listed below — a client sending
// user/isVerifiedPurchase/isApproved/helpfulCount/product/order alongside these
// fields never reaches the service layer with them; the server determines all of
// those independently (see review.service.js).
const createReviewSchema = z.object({
  rating: z.number().int('Rating must be a whole number').min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120, 'Title must be at most 120 characters'),
  comment: z.string().trim().min(10, 'Comment must be at least 10 characters').max(2000, 'Comment must be at most 2000 characters'),
  // Optional hint when a customer bought the product more than once and wants to
  // review a specific purchase — always independently re-verified server-side
  // (findEligibleOrderForReview), never trusted at face value.
  orderId: objectIdSchema.optional(),
});

const updateReviewSchema = z
  .object({
    rating: z.number().int('Rating must be a whole number').min(1).max(5).optional(),
    title: z.string().trim().min(3).max(120).optional(),
    comment: z.string().trim().min(10).max(2000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field must be provided' });

const reportReviewSchema = z.object({
  reason: z.enum(REPORT_REASONS),
});

module.exports = { createReviewSchema, updateReviewSchema, reportReviewSchema };
