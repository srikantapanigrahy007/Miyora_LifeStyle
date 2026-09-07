const catchAsync = require('../utils/catchAsync');
const sellerProductService = require('../services/sellerProduct.service');

const listProducts = catchAsync(async (req, res) => {
  const result = await sellerProductService.listSellerProducts(req.query, req.user);
  res.status(200).json({ success: true, message: 'Products fetched', data: result });
});

const createProduct = catchAsync(async (req, res) => {
  const product = await sellerProductService.createSellerProduct(req.body, req.user);
  res.status(201).json({ success: true, message: 'Product created', data: { product } });
});

const getProduct = catchAsync(async (req, res) => {
  const product = await sellerProductService.getSellerProduct(req.params.id, req.user);
  res.status(200).json({ success: true, message: 'Product fetched', data: { product } });
});

const updateProduct = catchAsync(async (req, res) => {
  const product = await sellerProductService.updateSellerProduct(req.params.id, req.body, req.user);
  res.status(200).json({ success: true, message: 'Product updated', data: { product } });
});

const updateStatus = catchAsync(async (req, res) => {
  const product = await sellerProductService.updateSellerProductStatus(req.params.id, req.body.isActive, req.user);
  res.status(200).json({ success: true, message: 'Product status updated', data: { product } });
});

module.exports = { listProducts, createProduct, getProduct, updateProduct, updateStatus };
