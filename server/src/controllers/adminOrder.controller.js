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

module.exports = { listOrders, getOrder, updateStatus };
