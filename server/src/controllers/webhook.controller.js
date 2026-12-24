const crypto = require('crypto');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');
const orderService = require('../services/order.service');

function hasValidSignature(rawBody, signature) {
  const expected = Buffer.from(crypto.createHmac('sha256', env.razorpay.webhookSecret).update(rawBody).digest('hex'));
  const actual = Buffer.from(String(signature || ''));
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

const razorpayWebhook = catchAsync(async (req, res) => {
  if (!env.razorpay.webhookSecret) {
    throw new ApiError(503, 'Webhook is not configured on this server');
  }
  if (!Buffer.isBuffer(req.body) || !hasValidSignature(req.body, req.get('x-razorpay-signature'))) {
    throw new ApiError(400, 'Invalid webhook signature');
  }

  const { event, payload } = JSON.parse(req.body.toString('utf8'));
  if (event === 'payment.captured') {
    await orderService.handleCapturedPayment(payload.payment.entity);
  }
  if (event === 'refund.processed' || event === 'refund.failed') {
    await orderService.handleRefundEvent(event, payload.refund.entity);
  }

  res.status(200).json({ success: true });
});

module.exports = { razorpayWebhook };
