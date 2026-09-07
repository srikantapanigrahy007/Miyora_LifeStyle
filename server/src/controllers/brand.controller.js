const catchAsync = require('../utils/catchAsync');
const brandService = require('../services/brand.service');

const listBrands = catchAsync(async (req, res) => {
  const includeInactive = req.user?.role === 'ADMIN' && req.query.includeInactive === 'true';
  const brands = await brandService.listBrands({ includeInactive });
  res.status(200).json({ success: true, message: 'Brands fetched', data: { brands } });
});

const getBrand = catchAsync(async (req, res) => {
  const brand = await brandService.getBrandById(req.params.id);
  res.status(200).json({ success: true, message: 'Brand fetched', data: { brand } });
});

const createBrand = catchAsync(async (req, res) => {
  const payload = { ...req.body };
  // A seller may create the brand itself but never curate its visibility — only an
  // admin may set isActive on creation (mirrors product.service.js stripping
  // isFeatured/seller for non-admin callers).
  if (req.user.role !== 'ADMIN') {
    delete payload.isActive;
  }
  const brand = await brandService.createBrand(payload);
  res.status(201).json({ success: true, message: 'Brand created', data: { brand } });
});

const updateBrand = catchAsync(async (req, res) => {
  const brand = await brandService.updateBrand(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Brand updated', data: { brand } });
});

const deleteBrand = catchAsync(async (req, res) => {
  await brandService.deleteBrand(req.params.id);
  res.status(200).json({ success: true, message: 'Brand deleted' });
});

module.exports = { listBrands, getBrand, createBrand, updateBrand, deleteBrand };
