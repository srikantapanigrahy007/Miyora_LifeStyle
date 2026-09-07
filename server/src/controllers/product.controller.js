const catchAsync = require('../utils/catchAsync');
const productService = require('../services/product.service');

const listProducts = catchAsync(async (req, res) => {
  const result = await productService.listProducts(req.query, req.user);
  res.status(200).json({ success: true, message: 'Products fetched', data: result });
});

const getProduct = catchAsync(async (req, res) => {
  const product = await productService.getProductById(req.params.id, req.user);
  res.status(200).json({ success: true, message: 'Product fetched', data: { product } });
});

const createProduct = catchAsync(async (req, res) => {
  const product = await productService.createProduct(req.body, req.user);
  res.status(201).json({ success: true, message: 'Product created', data: { product } });
});

const updateProduct = catchAsync(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body, req.user);
  res.status(200).json({ success: true, message: 'Product updated', data: { product } });
});

const deleteProduct = catchAsync(async (req, res) => {
  await productService.deleteProduct(req.params.id, req.user);
  res.status(200).json({ success: true, message: 'Product deleted' });
});

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };
