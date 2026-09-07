const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');

async function getWishlist(userId) {
  const wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    populate: [
      { path: 'brand', select: 'name slug' },
      { path: 'category', select: 'name slug' },
    ],
  });

  if (!wishlist) return [];

  // A referenced product may have been deleted since it was saved — drop those
  // references so the list stays clean rather than showing a broken card.
  const stale = wishlist.products.some((p) => !p);
  const products = wishlist.products.filter(Boolean);

  if (stale) {
    wishlist.products = products;
    await wishlist.save();
  }

  return products;
}

async function addToWishlist(userId, productId) {
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new ApiError(404, 'Product not found');
  }

  // $addToSet is atomic and inherently dedupes — no separate existence check needed.
  await Wishlist.findOneAndUpdate(
    { user: userId },
    { $addToSet: { products: productId } },
    { upsert: true }
  );

  return getWishlist(userId);
}

async function removeFromWishlist(userId, productId) {
  await Wishlist.updateOne({ user: userId }, { $pull: { products: productId } });
  return getWishlist(userId);
}

async function clearWishlist(userId) {
  await Wishlist.updateOne({ user: userId }, { $set: { products: [] } }, { upsert: true });
  return [];
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist, clearWishlist };
