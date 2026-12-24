const catchAsync = require('../utils/catchAsync');
const orderService = require('../services/order.service');

const listOrders = catchAsync(async (req, res) => {
  const result = await orderService.getOrders(req.user._id, req.query);
  res.status(200).json({ success: true, message: 'Orders fetched', data: result });
});

const getOrder = catchAsync(async (req, res) => {
  const order = await orderService.getOrderById(req.user._id, req.params.id);
  res.status(200).json({ success: true, message: 'Order fetched', data: { order } });
});

const createPayment = catchAsync(async (req, res) => {
  const result = await orderService.createPaymentOrder(req.user._id, req.body.addressId);
  res.status(201).json({ success: true, message: 'Payment order created', data: result });
});

const verifyPayment = catchAsync(async (req, res) => {
  const order = await orderService.verifyPayment(req.user._id, req.body);
  res.status(200).json({ success: true, message: 'Payment verified', data: { order } });
});

const cancelOrder = catchAsync(async (req, res) => {
  const order = await orderService.cancelOrder(req.user._id, req.params.id, req.body?.reason);
  res.status(200).json({ success: true, message: 'Order cancelled', data: { order } });
});

const confirmDelivery = catchAsync(async (req, res) => {
  const order = await orderService.confirmDelivery(req.user._id, req.params.id);
  res.status(200).json({ success: true, message: 'Delivery confirmed', data: { order } });
});

const requestReturn = catchAsync(async (req, res) => {
  const order = await orderService.requestReturn(req.user._id, req.params.id, req.body.reason);
  res.status(200).json({ success: true, message: 'Return requested', data: { order } });
});

module.exports = { listOrders, getOrder, createPayment, verifyPayment, cancelOrder, confirmDelivery, requestReturn };
