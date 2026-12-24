const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const videoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const specificationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

// Each variant is a concrete purchasable combination (e.g. Black / M) with its own
// SKU, stock, and optional price override — embedded rather than a separate
// collection since variants never need to be queried independently of their product.
const variantSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, trim: true, uppercase: true },
    attributes: { type: Map, of: String, default: {} },
    price: { type: Number, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    images: { type: [imageSchema], default: [] },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true },
    shortDescription: { type: String, trim: true, maxlength: 300, default: '' },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategory: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    images: {
      type: [imageSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one product image is required',
      },
    },
    videos: { type: [videoSchema], default: [] },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    discount: { type: Number, min: 0, max: 100, default: 0 },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, min: 0, default: 5 },
    // category-specific traits used for filtering/variant matching (size, color, ram, material, ...)
    attributes: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    // ordered key/value pairs for the spec-sheet display on a product page
    specifications: { type: [specificationSchema], default: [] },
    variants: { type: [variantSchema], default: [] },
    tags: { type: [String], default: [] },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    reviewSummary: {
      type: { text: String, reviewsKey: String, generatedAt: Date },
      select: false,
      default: undefined,
    },
  },
  { timestamps: true }
);

productSchema.index({ category: 1 });
productSchema.index({ subcategory: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ seller: 1 });
productSchema.index({ price: 1 });
productSchema.index({ isActive: 1, isFeatured: 1 });
productSchema.index({ tags: 1 });

// When a product has variants, the top-level stock is a derived total rather than
// an independently-set number — keeps listing/filtering by stock meaningful even
// though the canonical per-combination stock lives on each variant.
productSchema.pre('validate', function syncAggregateStock() {
  if (this.variants && this.variants.length > 0) {
    this.stock = this.variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
  }
});

module.exports = mongoose.model('Product', productSchema);
