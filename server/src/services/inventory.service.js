const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mapToObject(value) {
  if (!value) return {};
  if (value instanceof Map) return Object.fromEntries(value);
  return value;
}

function computeStatus(stock, threshold) {
  if (stock <= 0) return 'OUT_OF_STOCK';
  if (stock <= (threshold ?? 5)) return 'LOW_STOCK';
  return 'IN_STOCK';
}

// A product with variants is flattened to one inventory row per variant (stock is
// tracked per-variant there); a product without variants gets a single row using
// its own top-level stock — matches how Product.stock is already derived elsewhere
// (see Product.js's pre('validate') hook).
function flattenInventory(product) {
  const base = {
    productId: product._id,
    productName: product.name,
    image: product.images?.[0]?.url || '',
    categoryName: product.category?.name || '',
    brandName: product.brand?.name || '',
    lowStockThreshold: product.lowStockThreshold,
  };

  if (product.variants && product.variants.length > 0) {
    return product.variants.map((variant) => ({
      ...base,
      sku: variant.sku,
      variantId: variant._id,
      variantLabel: Object.entries(mapToObject(variant.attributes))
        .map(([k, v]) => `${k}: ${v}`)
        .join(', '),
      stock: variant.stock,
      status: computeStatus(variant.stock, product.lowStockThreshold),
    }));
  }

  return [
    {
      ...base,
      sku: product.sku,
      variantId: null,
      variantLabel: '',
      stock: product.stock,
      status: computeStatus(product.stock, product.lowStockThreshold),
    },
  ];
}

async function listInventory({ page, limit, search, category, status, seller } = {}) {
  const filter = {};
  if (category) filter.category = category;
  // `seller` is only ever set by the seller-scoped route (forced server-side to
  // req.user._id there, never read from client input) — omitted entirely for the
  // admin route, whose cross-seller visibility is unaffected by this addition.
  if (seller) filter.seller = seller;
  if (search) {
    const re = { $regex: escapeRegex(String(search)), $options: 'i' };
    filter.$or = [{ name: re }, { sku: re }, { 'variants.sku': re }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const findProducts = () =>
    Product.find(filter).sort({ name: 1 }).populate('brand', 'name').populate('category', 'name');

  if (status) {
    const rows = (await findProducts()).flatMap(flattenInventory).filter((row) => row.status === status);
    const total = rows.length;
    return {
      items: rows.slice(skip, skip + limitNum),
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
    };
  }

  const [products, total] = await Promise.all([
    findProducts().skip(skip).limit(limitNum),
    Product.countDocuments(filter),
  ]);

  return {
    items: products.flatMap(flattenInventory),
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  };
}

async function updateStock(productId, { variantId, stock }, requestingUser) {
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  // Admin (or a call with no requestingUser, i.e. the pre-existing admin-only route)
  // may update any product; a non-admin caller must own the product — same 404 (not
  // 403) pattern used everywhere else in this codebase to avoid confirming another
  // seller's product id exists.
  if (requestingUser && requestingUser.role !== 'ADMIN' && String(product.seller) !== String(requestingUser._id)) {
    throw new ApiError(404, 'Product not found');
  }

  if (variantId) {
    const variant = product.variants.id(variantId);
    if (!variant) {
      throw new ApiError(404, 'Variant not found');
    }
    variant.stock = stock;
  } else {
    if (product.variants && product.variants.length > 0) {
      throw new ApiError(400, 'This product has variants — update stock at the variant level');
    }
    product.stock = stock;
  }

  // The schema's min:0 on both product.stock and variant.stock is a second guard
  // against negative stock beyond the zod validation on the request body.
  await product.save();
  await product.populate([
    { path: 'brand', select: 'name' },
    { path: 'category', select: 'name' },
  ]);

  const rows = flattenInventory(product);
  return variantId ? rows.find((r) => String(r.variantId) === String(variantId)) : rows[0];
}

module.exports = { listInventory, updateStock };
