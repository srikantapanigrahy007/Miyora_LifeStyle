const Brand = require('../models/Brand');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { generateUniqueSlug } = require('../utils/slug');
const isValidObjectId = require('../utils/isValidObjectId');

async function createBrand(data) {
  const existing = await Brand.findOne({ name: data.name });
  if (existing) {
    throw new ApiError(409, 'A brand with this name already exists');
  }
  const slug = await generateUniqueSlug(Brand, data.slug || data.name);
  return Brand.create({ ...data, slug });
}

async function listBrands({ includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { isActive: true };
  return Brand.find(filter).sort({ name: 1 });
}

// Accepts either a Mongo _id or a slug — lets the frontend use SEO-friendly
// slug URLs (/brand/:slug) without a separate lookup endpoint.
async function getBrandById(id) {
  const query = isValidObjectId(id) ? { _id: id } : { slug: id };
  const brand = await Brand.findOne(query);
  if (!brand) {
    throw new ApiError(404, 'Brand not found');
  }
  return brand;
}

async function updateBrand(id, data) {
  const brand = await getBrandById(id);

  if (data.name && data.name !== brand.name) {
    const dupe = await Brand.findOne({ name: data.name, _id: { $ne: id } });
    if (dupe) {
      throw new ApiError(409, 'A brand with this name already exists');
    }
  }

  if (data.slug && data.slug !== brand.slug) {
    data.slug = await generateUniqueSlug(Brand, data.slug, id);
  }

  Object.assign(brand, data);
  await brand.save();
  return brand;
}

async function deleteBrand(id) {
  const brand = await getBrandById(id);

  const hasProducts = await Product.exists({ brand: id });
  if (hasProducts) {
    throw new ApiError(409, 'Cannot delete a brand that has products assigned to it');
  }

  await brand.deleteOne();
}

module.exports = { createBrand, listBrands, getBrandById, updateBrand, deleteBrand };
