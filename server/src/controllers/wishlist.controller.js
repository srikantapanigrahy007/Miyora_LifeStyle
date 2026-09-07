const catchAsync = require('../utils/catchAsync');
const wishlistService = require('../services/wishlist.service');

const listWishlist = catchAsync(async (req, res) => {
  const products = await wishlistService.getWishlist(req.user._id);
  res.status(200).json({ success: true, message: 'Wishlist fetched', data: { products } });
});

const addProduct = catchAsync(async (req, res) => {
  const products = await wishlistService.addToWishlist(req.user._id, req.params.productId);
  res.status(201).json({ success: true, message: 'Product added to wishlist', data: { products } });
});

const removeProduct = catchAsync(async (req, res) => {
  const products = await wishlistService.removeFromWishlist(req.user._id, req.params.productId);
  res.status(200).json({ success: true, message: 'Product removed from wishlist', data: { products } });
});

const clearWishlist = catchAsync(async (req, res) => {
  const products = await wishlistService.clearWishlist(req.user._id);
  res.status(200).json({ success: true, message: 'Wishlist cleared', data: { products } });
});

module.exports = { listWishlist, addProduct, removeProduct, clearWishlist };
