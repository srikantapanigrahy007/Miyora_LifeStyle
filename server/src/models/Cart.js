const mongoose = require('mongoose');

// Snapshots (name/image/price/attributes) exist purely for display continuity if a
// product changes later — the authoritative price/stock are always recomputed live
// from the current Product/variant on every read (see cart.service.js#decorateCartItem).
const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    quantity: { type: Number, required: true, min: 1 },
    priceSnapshot: { type: Number, required: true, min: 0 },
    nameSnapshot: { type: String, required: true },
    imageSnapshot: { type: String, default: '' },
    selectedAttributes: { type: Map, of: String, default: {} },
  },
  { timestamps: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
