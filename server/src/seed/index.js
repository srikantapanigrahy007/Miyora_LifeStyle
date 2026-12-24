// Idempotent development seed: upserts by natural key (slug/email/sku) so re-running
// never destroys unrelated data that already exists in the database.
require('dotenv').config();
const mongoose = require('mongoose');
const env = require('../config/env');
const logger = require('../utils/logger');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const User = require('../models/User');
const Product = require('../models/Product');
const { generateUniqueSlug } = require('../utils/slug');
const { categories, brands, users, products } = require('./data');

async function upsertCategory(def, categoryMap) {
  const existing = await Category.findOne({ slug: def.slug });
  if (existing) {
    categoryMap.set(def.slug, existing._id);
    return existing;
  }
  const parentId = def.parentSlug ? categoryMap.get(def.parentSlug) : null;
  const created = await Category.create({
    name: def.name,
    slug: def.slug,
    description: def.description || '',
    parentCategory: parentId || null,
    displayOrder: def.displayOrder || 0,
  });
  categoryMap.set(def.slug, created._id);
  return created;
}

async function upsertBrand(def) {
  const existing = await Brand.findOne({ slug: def.slug });
  if (existing) return existing;
  return Brand.create(def);
}

async function upsertUser(def) {
  const existing = await User.findOne({ email: def.email });
  if (existing) return existing;
  if (!def.password) {
    throw new Error(`Set the seed password variable for ${def.email} (see .env.example)`);
  }
  return User.create(def);
}

async function upsertProduct(def, categoryMap, brandMap, userMap) {
  const existing = await Product.findOne({ sku: def.sku });
  if (existing) return { product: existing, created: false };

  const { categorySlug, subcategorySlug, brandSlug, sellerEmail, ...rest } = def;
  const slug = await generateUniqueSlug(Product, def.slug || def.name);
  const payload = {
    ...rest,
    slug,
    category: categoryMap.get(categorySlug),
    subcategory: subcategorySlug ? categoryMap.get(subcategorySlug) : undefined,
    brand: brandMap.get(brandSlug),
    seller: userMap.get(sellerEmail),
  };

  const product = await Product.create(payload);
  return { product, created: true };
}

async function run() {
  await mongoose.connect(env.mongoUri);
  logger.info('Seeding Miyora Lifestyle development data...');

  const categoryMap = new Map();
  for (const def of categories) {
    // eslint-disable-next-line no-await-in-loop
    await upsertCategory(def, categoryMap);
  }

  const brandMap = new Map();
  for (const def of brands) {
    // eslint-disable-next-line no-await-in-loop
    const brand = await upsertBrand(def);
    brandMap.set(def.slug, brand._id);
  }

  const userMap = new Map();
  for (const def of users) {
    // eslint-disable-next-line no-await-in-loop
    const user = await upsertUser(def);
    userMap.set(def.email, user._id);
  }

  let createdCount = 0;
  for (const def of products) {
    // eslint-disable-next-line no-await-in-loop
    const { created } = await upsertProduct(def, categoryMap, brandMap, userMap);
    if (created) createdCount += 1;
  }

  logger.info(
    `Seed complete. Categories: ${categoryMap.size}, Brands: ${brandMap.size}, Users: ${userMap.size}, Products newly created: ${createdCount}/${products.length}`
  );
  await mongoose.disconnect();
}

run().catch((err) => {
  logger.error('Seeding failed:', err);
  process.exit(1);
});
