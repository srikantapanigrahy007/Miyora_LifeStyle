const catchAsync = require('../utils/catchAsync');
const cartService = require('../services/cart.service');

const getCart = catchAsync(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  res.status(200).json({ success: true, message: 'Cart fetched', data: { cart } });
});

const addItem = catchAsync(async (req, res) => {
  const cart = await cartService.addItemToCart(req.user._id, req.body);
  res.status(201).json({ success: true, message: 'Item added to cart', data: { cart } });
});

const updateItem = catchAsync(async (req, res) => {
  const cart = await cartService.updateItemQuantity(req.user._id, req.params.itemId, req.body.quantity);
  res.status(200).json({ success: true, message: 'Cart item updated', data: { cart } });
});

const removeItem = catchAsync(async (req, res) => {
  const cart = await cartService.removeItemFromCart(req.user._id, req.params.itemId);
  res.status(200).json({ success: true, message: 'Item removed from cart', data: { cart } });
});

const clearCart = catchAsync(async (req, res) => {
  const cart = await cartService.clearCart(req.user._id);
  res.status(200).json({ success: true, message: 'Cart cleared', data: { cart } });
});

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
