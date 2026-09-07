const { z } = require('zod');
const { objectIdSchema } = require('./common.validator');
const { ORDER_STATUSES } = require('../constants/order.constants');

const createPaymentSchema = z.object({
  addressId: objectIdSchema,
});

const updateOrderStatusSchema = z.object({
  orderStatus: z.enum(ORDER_STATUSES),
});

const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().trim().min(1, 'razorpayOrderId is required'),
  razorpayPaymentId: z.string().trim().min(1, 'razorpayPaymentId is required'),
  razorpaySignature: z.string().trim().min(1, 'razorpaySignature is required'),
});

const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

module.exports = { createPaymentSchema, verifyPaymentSchema, cancelOrderSchema, updateOrderStatusSchema };
