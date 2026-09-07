const { z } = require('zod');
const { objectIdSchema } = require('./common.validator');

const imageSchema = z
  .object({
    url: z.string().trim().url().optional().or(z.literal('')),
    publicId: z.string().trim().optional(),
  })
  .optional();

const baseFields = {
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  image: imageSchema,
  parentCategory: objectIdSchema.nullable().optional(),
  isActive: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
};

const createCategorySchema = z.object(baseFields);
const updateCategorySchema = z.object(baseFields).partial();

module.exports = { createCategorySchema, updateCategorySchema };
