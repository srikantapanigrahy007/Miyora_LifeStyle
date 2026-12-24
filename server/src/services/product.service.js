const Product = require('../models/Product');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const User = require('../models/User');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const { generateUniqueSlug } = require('../utils/slug');
const isValidObjectId = require('../utils/isValidObjectId');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function validateCategoryLinkage(categoryId, subcategoryId) {
  const categoryDoc = await Category.findById(categoryId);
  if (!categoryDoc) {
    throw new ApiError(400, 'category does not reference an existing category');
  }

  if (subcategoryId) {
    const subDoc = await Category.findById(subcategoryId);
    if (!subDoc) {
      throw new ApiError(400, 'subcategory does not reference an existing category');
    }
    if (!subDoc.parentCategory || String(subDoc.parentCategory) !== String(categoryId)) {
      throw new ApiError(400, 'subcategory must be a direct child of the given category');
    }
  }
}

async function validateBrandExists(brandId) {
  const brandDoc = await Brand.findById(brandId);
  if (!brandDoc) {
    throw new ApiError(400, 'brand does not reference an existing brand');
  }
}

function assertNoDuplicateSkusInPayload(sku, variants = []) {
  const skus = [sku, ...variants.map((v) => v.sku)].filter(Boolean).map((s) => s.toUpperCase());
  if (new Set(skus).size !== skus.length) {
    throw new ApiError(400, 'Duplicate SKU values within the same product');
  }
}

async function assertSkusAvailable(sku, variants = [], excludeProductId) {
  const skus = [sku, ...variants.map((v) => v.sku)].filter(Boolean).map((s) => s.toUpperCase());
  if (skus.length === 0) return;

  const query = { $or: [{ sku: { $in: skus } }, { 'variants.sku': { $in: skus } }] };
  if (excludeProductId) {
    query._id = { $ne: excludeProductId };
  }

  const clash = await Product.exists(query);
  if (clash) {
    throw new ApiError(409, 'One or more SKU values are already in use by another product');
  }
}

async function resolveSellerForCreate(data, requestingUser) {
  if (requestingUser.role === 'ADMIN' && data.seller) {
    const sellerUser = await User.findById(data.seller);
    if (!sellerUser || !['SELLER', 'ADMIN'].includes(sellerUser.role)) {
      throw new ApiError(400, 'seller must reference an existing SELLER or ADMIN user');
    }
    return sellerUser._id;
  }
  return requestingUser._id;
}

async function createProduct(data, requestingUser) {
  await validateCategoryLinkage(data.category, data.subcategory);
  await validateBrandExists(data.brand);
  assertNoDuplicateSkusInPayload(data.sku, data.variants);
  await assertSkusAvailable(data.sku, data.variants);

  const seller = await resolveSellerForCreate(data, requestingUser);
  const slug = await generateUniqueSlug(Product, data.slug || data.name);

  const payload = { ...data, slug, seller };
  // Curation flags and review aggregates are never client-settable.
  if (requestingUser.role !== 'ADMIN') {
    delete payload.isFeatured;
  }
  delete payload.rating;
  delete payload.reviewCount;

  return Product.create(payload);
}

function getSearchWords(search) {
  const text = search.trim().toLowerCase().replace(/\bsmart\s+phone/g, 'smartphone');
  if (/^(phone|mobile)s?$/.test(text)) return ['smartphone'];
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word));
}

async function buildSearchConditions(search) {
  const [brands, categories] = await Promise.all([Brand.find().select('name'), Category.find().select('name')]);

  return getSearchWords(search).map((word) => {
    const re = new RegExp(escapeRegex(word), 'i');
    const brandIds = brands.filter(({ name }) => re.test(name)).map(({ _id }) => _id);
    const categoryIds = categories.filter(({ name }) => re.test(name)).map(({ _id }) => _id);
    return {
      $or: [
        { name: re },
        { tags: re },
        { brand: { $in: brandIds } },
        { category: { $in: categoryIds } },
        { subcategory: { $in: categoryIds } },
      ],
    };
  });
}

async function listProducts(query, requestingUser) {
  const { category, brand, seller, minPrice, maxPrice, featured, search, page, limit, sort, isActive } = query;

  const filter = {};

  if (category) {
    if (!isValidObjectId(category)) throw new ApiError(400, 'Invalid category id');
    filter.$or = [{ category }, { subcategory: category }];
  }
  if (brand) {
    if (!isValidObjectId(brand)) throw new ApiError(400, 'Invalid brand id');
    filter.brand = brand;
  }
  if (seller) {
    if (!isValidObjectId(seller)) throw new ApiError(400, 'Invalid seller id');
    filter.seller = seller;
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
  }
  if (featured === 'true') {
    filter.isFeatured = true;
  }
  if (search) {
    const conditions = await buildSearchConditions(String(search));
    if (conditions.length > 0) filter.$and = conditions;
  }

  // Visibility: admins see everything; a seller sees every status of their own
  // catalog only when explicitly filtering by their own id; everyone else (and a
  // seller browsing generally) only ever sees published products.
  const isAdmin = requestingUser?.role === 'ADMIN';
  const isOwnerSellerQuery = Boolean(seller && requestingUser && String(requestingUser._id) === String(seller));
  if (!isAdmin && !isOwnerSellerQuery) {
    filter.isActive = true;
  } else if ((isAdmin || isOwnerSellerQuery) && (isActive === 'true' || isActive === 'false')) {
    // Only a caller who already has full visibility (admin, or a seller looking at
    // their own catalog) may narrow further by status — everyone else's visibility
    // above is a hard rule, not something a query param can override.
    filter.isActive = isActive === 'true';
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1 },
    name_asc: { name: 1 },
  };
  const sortBy = sortMap[sort] || sortMap.newest;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum)
      .populate('brand', 'name slug logo')
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .populate('seller', 'name'),
    Product.countDocuments(filter),
  ]);

  return {
    products: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

// Accepts either a Mongo _id or a slug — lets the frontend use SEO-friendly
// slug URLs (/products/:slug) without a separate lookup endpoint.
async function getProductById(id, requestingUser) {
  const query = isValidObjectId(id) ? { _id: id } : { slug: id };
  const product = await Product.findOne(query)
    .populate('brand', 'name slug logo')
    .populate('category', 'name slug')
    .populate('subcategory', 'name slug')
    .populate('seller', 'name');

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const isAdmin = requestingUser?.role === 'ADMIN';
  const isOwner = Boolean(
    requestingUser && String(product.seller?._id || product.seller) === String(requestingUser._id)
  );
  if (!product.isActive && !isAdmin && !isOwner) {
    throw new ApiError(404, 'Product not found');
  }

  return product;
}

async function updateProduct(id, data, requestingUser) {
  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const isAdmin = requestingUser.role === 'ADMIN';
  const isOwner = String(product.seller) === String(requestingUser._id);
  if (!isAdmin && !isOwner) {
    throw new ApiError(403, 'You do not have permission to modify this product');
  }

  if (data.category !== undefined || data.subcategory !== undefined) {
    const nextCategory = data.category !== undefined ? data.category : String(product.category);
    const nextSubcategory =
      data.subcategory !== undefined ? data.subcategory : product.subcategory ? String(product.subcategory) : undefined;
    await validateCategoryLinkage(nextCategory, nextSubcategory);
  }

  if (data.brand !== undefined) {
    await validateBrandExists(data.brand);
  }

  if (data.sku !== undefined || data.variants !== undefined) {
    const nextSku = data.sku !== undefined ? data.sku : product.sku;
    const nextVariants = data.variants !== undefined ? data.variants : product.variants;
    assertNoDuplicateSkusInPayload(nextSku, nextVariants);
    await assertSkusAvailable(nextSku, nextVariants, id);
  }

  if (!isAdmin) {
    // Sellers may never reassign ownership or self-curate as featured.
    delete data.seller;
    delete data.isFeatured;
  } else if (data.seller !== undefined) {
    const sellerUser = await User.findById(data.seller);
    if (!sellerUser || !['SELLER', 'ADMIN'].includes(sellerUser.role)) {
      throw new ApiError(400, 'seller must reference an existing SELLER or ADMIN user');
    }
    data.seller = sellerUser._id;
  }
  delete data.rating;
  delete data.reviewCount;

  if (data.slug && data.slug !== product.slug) {
    data.slug = await generateUniqueSlug(Product, data.slug, id);
  }

  Object.assign(product, data);
  await product.save();
  return product;
}

async function deleteProduct(id, requestingUser) {
  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const isAdmin = requestingUser.role === 'ADMIN';
  const isOwner = String(product.seller) === String(requestingUser._id);
  if (!isAdmin && !isOwner) {
    throw new ApiError(403, 'You do not have permission to delete this product');
  }

  const hasOrders = await Order.exists({ 'items.product': product._id });
  if (hasOrders) {
    throw new ApiError(409, 'This product has been ordered before, so it cannot be deleted. Deactivate it instead to hide it from the store.');
  }

  await product.deleteOne();
}

module.exports = { createProduct, listProducts, getProductById, updateProduct, deleteProduct, getSearchWords };
