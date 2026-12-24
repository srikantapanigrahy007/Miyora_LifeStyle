const catchAsync = require('../utils/catchAsync');
const orderService = require('../services/order.service');

const listOrders = catchAsync(async (req, res) => {
  const result = await orderService.getAdminOrders(req.query);
  res.status(200).json({ success: true, message: 'Orders fetched', data: result });
});

const getOrder = catchAsync(async (req, res) => {
  const order = await orderService.getAdminOrderById(req.params.id);
  res.status(200).json({ success: true, message: 'Order fetched', data: { order } });
});

const updateStatus = catchAsync(async (req, res) => {
  const order = await orderService.updateOrderStatusByAdmin(req.params.id, req.body.orderStatus);
  res.status(200).json({ success: true, message: 'Order status updated', data: { order } });
});

const retryStock = catchAsync(async (req, res) => {
  const result = await orderService.retryStockByAdmin(req.params.id);
  const message = result.shortItems.length === 0 ? 'Stock allocated and order confirmed' : 'Some items are still short on stock';
  res.status(200).json({ success: true, message, data: result });
});

const refund = catchAsync(async (req, res) => {
  const order = await orderService.refundOrderByAdmin(req.params.id);
  res.status(200).json({ success: true, message: 'Refund requested', data: { order } });
});

const syncRefund = catchAsync(async (req, res) => {
  const order = await orderService.syncRefundStatusByAdmin(req.params.id);
  res.status(200).json({ success: true, message: 'Refund status updated', data: { order } });
});

const decideReturn = catchAsync(async (req, res) => {
  const order = await orderService.decideReturnByAdmin(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Return updated', data: { order } });
});

const markReturnReceived = catchAsync(async (req, res) => {
  const order = await orderService.markReturnReceivedByAdmin(req.params.id);
  res.status(200).json({ success: true, message: 'Return received and refund requested', data: { order } });
});

module.exports = { listOrders, getOrder, updateStatus, retryStock, refund, syncRefund, decideReturn, markReturnReceived };
