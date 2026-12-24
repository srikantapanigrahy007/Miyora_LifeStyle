const { z } = require('zod');
const { objectIdSchema } = require('./common.validator');

const imageSchema = z.object({
  url: z.string().trim().url('Image url must be a valid URL'),
  publicId: z.string().trim().optional(),
});

const videoSchema = z.object({
  url: z.string().trim().url('Video url must be a valid URL'),
  publicId: z.string().trim().optional(),
});

const specificationSchema = z.object({
  key: z.string().trim().min(1).max(100),
  value: z.string().trim().min(1).max(500),
});

const variantSchema = z.object({
  _id: objectIdSchema.optional(),
  sku: z.string().trim().min(1, 'Variant SKU is required').max(60),
  attributes: z.record(z.string(), z.string()).optional(),
  price: z.number().min(0).optional(),
  stock: z.number().int('Variant stock must be a whole number').min(0),
  images: z.array(imageSchema).optional(),
});

const baseProductFields = {
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(200),
  slug: z.string().trim().min(2).max(220).optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  shortDescription: z.string().trim().max(300).optional(),
  brand: objectIdSchema,
  category: objectIdSchema,
  subcategory: objectIdSchema.optional(),
  images: z.array(imageSchema).min(1, 'At least one product image is required'),
  videos: z.array(videoSchema).optional(),
  price: z.number().min(0, 'Price cannot be negative'),
  compareAtPrice: z.number().min(0).optional(),
  discount: z.number().min(0).max(100).optional(),
  sku: z.string().trim().min(1, 'SKU is required').max(60),
  stock: z.number().int('Stock must be a whole number').min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  variants: z.array(variantSchema).optional(),
  attributes: z.record(z.string(), z.unknown()).optional(),
  specifications: z.array(specificationSchema).optional(),
  tags: z.array(z.string().trim()).optional(),
  seller: objectIdSchema.optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
};

const priceOrderRefinement = (data, ctx) => {
  if (data.compareAtPrice !== undefined && data.price !== undefined && data.compareAtPrice < data.price) {
    ctx.addIssue({
      code: 'custom',
      path: ['compareAtPrice'],
      message: 'compareAtPrice must be greater than or equal to price',
    });
  }
};

const createProductSchema = z.object(baseProductFields).superRefine(priceOrderRefinement);
const updateProductSchema = z.object(baseProductFields).partial().superRefine(priceOrderRefinement);

const updateProductStatusSchema = z.object({
  isActive: z.boolean(),
});

module.exports = { createProductSchema, updateProductSchema, updateProductStatusSchema };
