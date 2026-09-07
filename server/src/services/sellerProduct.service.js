const productService = require('./product.service');
const ApiError = require('../utils/ApiError');

// Deliberately thin — product.service.js already enforces every ownership rule a
// seller route needs:
//   - createProduct's resolveSellerForCreate() silently discards a client-supplied
//     `seller` field for any non-admin caller and forces req.user._id instead.
//   - updateProduct()/deleteProduct() both 403 a non-owner, non-admin caller, and
//     strip `seller`/`isFeatured` from the payload before applying it.
// This wrapper only adds what's missing: forcing the LIST query to the caller's own
// products (never trusting a client-supplied seller id), and a hard ownership check
// on GET-by-id (an active product is otherwise publicly visible to anyone, which is
// correct for the storefront but not for a seller's own product page).

async function createSellerProduct(data, sellerUser) {
  return productService.createProduct(data, sellerUser);
}

async function listSellerProducts(query, sellerUser) {
  const scoped = { ...query, seller: String(sellerUser._id) };
  return productService.listProducts(scoped, sellerUser);
}

async function getSellerProduct(id, sellerUser) {
  const product = await productService.getProductById(id, sellerUser);
  const ownerId = product.seller?._id || product.seller;
  if (String(ownerId) !== String(sellerUser._id)) {
    // Product exists (and may be perfectly active/public) but isn't this seller's —
    // 404 rather than 403 so this never confirms another seller's product id.
    throw new ApiError(404, 'Product not found');
  }
  return product;
}

async function updateSellerProduct(id, data, sellerUser) {
  return productService.updateProduct(id, data, sellerUser);
}

async function updateSellerProductStatus(id, isActive, sellerUser) {
  return productService.updateProduct(id, { isActive }, sellerUser);
}

module.exports = {
  createSellerProduct,
  listSellerProducts,
  getSellerProduct,
  updateSellerProduct,
  updateSellerProductStatus,
};
