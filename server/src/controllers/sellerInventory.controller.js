const catchAsync = require('../utils/catchAsync');
const inventoryService = require('../services/inventory.service');

const listInventory = catchAsync(async (req, res) => {
  const result = await inventoryService.listInventory({ ...req.query, seller: String(req.user._id) });
  res.status(200).json({ success: true, message: 'Inventory fetched', data: result });
});

const updateStock = catchAsync(async (req, res) => {
  const item = await inventoryService.updateStock(req.params.productId, req.body, req.user);
  res.status(200).json({ success: true, message: 'Stock updated', data: { item } });
});

module.exports = { listInventory, updateStock };
