const { z } = require('zod');
const { objectIdSchema } = require('./common.validator');

const updateInventorySchema = z.object({
  variantId: objectIdSchema.optional().nullable(),
  stock: z.number().int('Stock must be a whole number').min(0, 'Stock cannot be negative'),
});

module.exports = { updateInventorySchema };
