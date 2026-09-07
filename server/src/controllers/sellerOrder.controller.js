const catchAsync = require('../utils/catchAsync');
const sellerOrderService = require('../services/sellerOrder.service');

const listOrders = catchAsync(async (req, res) => {
  const result = await sellerOrderService.getSellerOrders(req.user._id, req.query);
  res.status(200).json({ success: true, message: 'Orders fetched', data: result });
});

const getOrder = catchAsync(async (req, res) => {
  const order = await sellerOrderService.getSellerOrderById(req.user._id, req.params.id);
  res.status(200).json({ success: true, message: 'Order fetched', data: { order } });
});

const updateStatus = catchAsync(async (req, res) => {
  const order = await sellerOrderService.updateSellerOrderItemStatus(req.user._id, req.params.id, req.body.itemStatus);
  res.status(200).json({ success: true, message: 'Order status updated', data: { order } });
});

module.exports = { listOrders, getOrder, updateStatus };
