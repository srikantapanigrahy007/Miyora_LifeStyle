const catchAsync = require('../utils/catchAsync');
const categoryService = require('../services/category.service');

const listCategories = catchAsync(async (req, res) => {
  const includeInactive = req.user?.role === 'ADMIN' && req.query.includeInactive === 'true';
  const categories = await categoryService.listCategories({ includeInactive });
  res.status(200).json({ success: true, message: 'Categories fetched', data: { categories } });
});

const getCategory = catchAsync(async (req, res) => {
  const category = await categoryService.getCategoryById(req.params.id);
  res.status(200).json({ success: true, message: 'Category fetched', data: { category } });
});

const createCategory = catchAsync(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json({ success: true, message: 'Category created', data: { category } });
});

const updateCategory = catchAsync(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Category updated', data: { category } });
});

const deleteCategory = catchAsync(async (req, res) => {
  await categoryService.deleteCategory(req.params.id);
  res.status(200).json({ success: true, message: 'Category deleted' });
});

module.exports = { listCategories, getCategory, createCategory, updateCategory, deleteCategory };
