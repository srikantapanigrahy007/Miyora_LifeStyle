const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');

function mapToObject(value) {
  if (!value) return {};
  if (value instanceof Map) return Object.fromEntries(value);
  return value;
}

function sameVariant(a, b) {
  const av = a ? String(a) : null;
  const bv = b ? String(b) : null;
  return av === bv;
}

function isProductActive(product) {
  return Boolean(product.isActive && product.brand?.isActive !== false && product.category?.isActive !== false);
}

// Resolves and validates a product/variant a customer is trying to ADD to their cart.
// Never trusts price/stock from the request — both are read fresh from MongoDB here.
async function resolveAddTarget(productId, variantId) {
  const product = await Product.findById(productId)
    .populate('brand', 'isActive')
    .populate('category', 'isActive');

  if (!product || !isProductActive(product)) {
    throw new ApiError(404, 'Product not found');
  }

  if (variantId) {
    if (!product.variants || product.variants.length === 0) {
      throw new ApiError(400, 'This product does not have variants');
    }
    const variant = product.variants.id(variantId);
    if (!variant) {
      throw new ApiError(404, 'Selected variant not found');
    }
    return { product, variant, unitPrice: variant.price ?? product.price, stock: variant.stock };
  }

  if (product.variants && product.variants.length > 0) {
    throw new ApiError(400, 'Please select a variant before adding this product to your cart');
  }

  return { product, variant: null, unitPrice: product.price, stock: product.stock };
}

// Same idea, but for a product/variant that's already sitting in the cart — different
// error framing since the fix here is "remove it", not "pick something else".
async function resolveExistingTarget(productId, variantId) {
  const product = await Product.findById(productId)
    .populate('brand', 'isActive')
    .populate('category', 'isActive');

  if (!product || !isProductActive(product)) {
    throw new ApiError(409, 'This product is no longer available. Please remove it from your cart.');
  }

  if (variantId) {
    const variant = product.variants.id(variantId);
    if (!variant) {
      throw new ApiError(409, 'This variant is no longer available. Please remove it from your cart.');
    }
    return { stock: variant.stock };
  }

  return { stock: product.stock };
}

function decorateCartItem(item, product) {
  const base = {
    _id: item._id,
    productId: item.product,
    variantId: item.variantId || null,
    quantity: item.quantity,
    name: item.nameSnapshot,
    image: item.imageSnapshot,
    selectedAttributes: mapToObject(item.selectedAttributes),
  };

  if (!product) {
    return {
      ...base,
      slug: null,
      brandName: null,
      price: item.priceSnapshot,
      availableStock: 0,
      available: false,
      unavailableReason: 'This product no longer exists',
      subtotal: 0,
    };
  }

  let variant = null;
  if (item.variantId) {
    variant = product.variants.id(item.variantId);
  }

  if (item.variantId && !variant) {
    return {
      ...base,
      slug: product.slug,
      brandName: product.brand?.name || null,
      price: item.priceSnapshot,
      availableStock: 0,
      available: false,
      unavailableReason: 'This variant is no longer available',
      subtotal: 0,
    };
  }

  if (!isProductActive(product)) {
    return {
      ...base,
      slug: product.slug,
      brandName: product.brand?.name || null,
      price: item.priceSnapshot,
      availableStock: 0,
      available: false,
      unavailableReason: 'This product is currently unavailable',
      subtotal: 0,
    };
  }

  const stock = variant ? variant.stock : product.stock;
  const price = variant?.price ?? product.price;
  const insufficientStock = item.quantity > stock;

  return {
    ...base,
    slug: product.slug,
    brandName: product.brand?.name || null,
    price,
    availableStock: stock,
    available: stock > 0 && !insufficientStock,
    unavailableReason: stock <= 0 ? 'Out of stock' : insufficientStock ? `Only ${stock} left in stock` : null,
    subtotal: price * item.quantity,
  };
}

async function getCart(userId) {
  const cart = await Cart.findOne({ user: userId });
  const items = cart?.items || [];

  if (items.length === 0) {
    return { items: [], itemCount: 0, subtotal: 0 };
  }

  const productIds = [...new Set(items.map((i) => String(i.product)))];
  const products = await Product.find({ _id: { $in: productIds } })
    .populate('brand', 'name isActive')
    .populate('category', 'isActive');
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const decorated = items.map((item) => decorateCartItem(item, productMap.get(String(item.product))));
  const itemCount = decorated.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = decorated.reduce((sum, i) => sum + (i.available ? i.subtotal : 0), 0);

  return { items: decorated, itemCount, subtotal };
}

async function addItemToCart(userId, { productId, variantId, quantity }) {
  const { product, variant, unitPrice, stock } = await resolveAddTarget(productId, variantId);

  if (stock <= 0) {
    throw new ApiError(409, 'This item is currently out of stock');
  }

  const cart = await Cart.findOne({ user: userId }, { items: 1 });
  const existing = cart?.items.find(
    (i) => String(i.product) === String(productId) && sameVariant(i.variantId, variantId)
  );
  const nextQuantity = (existing?.quantity || 0) + quantity;
  if (nextQuantity > stock) {
    throw new ApiError(422, `Only ${stock} unit(s) available for this item`);
  }

  const snapshot = {
    priceSnapshot: unitPrice,
    nameSnapshot: product.name,
    imageSnapshot: variant?.images?.[0]?.url || product.images?.[0]?.url || '',
    selectedAttributes: variant?.attributes || {},
  };

  if (existing) {
    await Cart.updateOne(
      { user: userId, 'items._id': existing._id },
      {
        $inc: { 'items.$.quantity': quantity },
        $set: {
          'items.$.priceSnapshot': snapshot.priceSnapshot,
          'items.$.nameSnapshot': snapshot.nameSnapshot,
          'items.$.imageSnapshot': snapshot.imageSnapshot,
        },
      }
    );
  } else {
    await Cart.findOneAndUpdate(
      { user: userId },
      {
        $push: {
          items: {
            product: productId,
            variantId: variantId || null,
            quantity,
            ...snapshot,
          },
        },
      },
      { upsert: true }
    );
  }

  return getCart(userId);
}

async function updateItemQuantity(userId, itemId, quantity) {
  const cart = await Cart.findOne({ user: userId, 'items._id': itemId });
  if (!cart) {
    throw new ApiError(404, 'Cart item not found');
  }

  const item = cart.items.id(itemId);
  const { stock } = await resolveExistingTarget(item.product, item.variantId);

  if (quantity > stock) {
    throw new ApiError(422, `Only ${stock} unit(s) available for this item`);
  }

  await Cart.updateOne({ user: userId, 'items._id': itemId }, { $set: { 'items.$.quantity': quantity } });

  return getCart(userId);
}

async function removeItemFromCart(userId, itemId) {
  // MongoDB reports modifiedCount:1 for a $pull even when nothing matched inside the
  // array, so existence must be asserted in the query filter itself (matchedCount),
  // not inferred from modifiedCount.
  const result = await Cart.updateOne(
    { user: userId, 'items._id': itemId },
    { $pull: { items: { _id: itemId } } }
  );
  if (result.matchedCount === 0) {
    throw new ApiError(404, 'Cart item not found');
  }
  return getCart(userId);
}

async function clearCart(userId) {
  await Cart.updateOne({ user: userId }, { $set: { items: [] } }, { upsert: true });
  return getCart(userId);
}

module.exports = { getCart, addItemToCart, updateItemQuantity, removeItemFromCart, clearCart };
