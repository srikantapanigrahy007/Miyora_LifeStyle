const { z } = require('zod');
const { objectIdSchema } = require('./common.validator');

const quantitySchema = z
  .number()
  .int('Quantity must be a whole number')
  .min(1, 'Quantity must be at least 1')
  .max(999, 'Quantity is too large');

const addCartItemSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema.optional().nullable(),
  quantity: quantitySchema.default(1),
});

const updateCartItemSchema = z.object({
  quantity: quantitySchema,
});

module.exports = { addCartItemSchema, updateCartItemSchema };
