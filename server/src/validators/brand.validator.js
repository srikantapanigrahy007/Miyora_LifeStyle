const { z } = require('zod');

const imageSchema = z
  .object({
    url: z.string().trim().url().optional().or(z.literal('')),
    publicId: z.string().trim().optional(),
  })
  .optional();

const baseFields = {
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150),
  slug: z.string().trim().min(2).max(170).optional(),
  description: z.string().trim().max(1000).optional(),
  logo: imageSchema,
  banner: imageSchema,
  website: z.string().trim().url().optional().or(z.literal('')),
  isActive: z.boolean().optional(),
};

const createBrandSchema = z.object(baseFields);
const updateBrandSchema = z.object(baseFields).partial();

module.exports = { createBrandSchema, updateBrandSchema };
