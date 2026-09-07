const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { generateUniqueSlug } = require('../utils/slug');
const isValidObjectId = require('../utils/isValidObjectId');

async function assertValidParent(parentCategory, selfId) {
  if (!parentCategory) return;
  if (selfId && String(parentCategory) === String(selfId)) {
    throw new ApiError(400, 'A category cannot be its own parent');
  }

  const parent = await Category.findById(parentCategory);
  if (!parent) {
    throw new ApiError(400, 'parentCategory does not reference an existing category');
  }

  if (selfId) {
    let current = parent;
    while (current?.parentCategory) {
      if (String(current.parentCategory) === String(selfId)) {
        throw new ApiError(400, 'This would create a circular category hierarchy');
      }
      // eslint-disable-next-line no-await-in-loop
      current = await Category.findById(current.parentCategory);
    }
  }
}

async function createCategory(data) {
  await assertValidParent(data.parentCategory);
  const slug = await generateUniqueSlug(Category, data.slug || data.name);
  return Category.create({ ...data, slug });
}

async function listCategories({ includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { isActive: true };
  return Category.find(filter).sort({ displayOrder: 1, name: 1 });
}

// Accepts either a Mongo _id or a slug — lets the frontend use SEO-friendly
// slug URLs (/category/:slug) without a separate lookup endpoint.
async function getCategoryById(id) {
  const query = isValidObjectId(id) ? { _id: id } : { slug: id };
  const category = await Category.findOne(query);
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }
  return category;
}

async function updateCategory(id, data) {
  const category = await getCategoryById(id);

  if (data.parentCategory !== undefined) {
    await assertValidParent(data.parentCategory, id);
  }

  if (data.slug && data.slug !== category.slug) {
    data.slug = await generateUniqueSlug(Category, data.slug, id);
  }

  Object.assign(category, data);
  await category.save();
  return category;
}

async function deleteCategory(id) {
  const category = await getCategoryById(id);

  const hasChildren = await Category.exists({ parentCategory: id });
  if (hasChildren) {
    throw new ApiError(409, 'Cannot delete a category that has subcategories');
  }

  const hasProducts = await Product.exists({ $or: [{ category: id }, { subcategory: id }] });
  if (hasProducts) {
    throw new ApiError(409, 'Cannot delete a category that has products assigned to it');
  }

  await category.deleteOne();
}

module.exports = { createCategory, listCategories, getCategoryById, updateCategory, deleteCategory };
