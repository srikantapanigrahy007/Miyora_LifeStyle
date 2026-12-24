const { z } = require('zod');

const productDescriptionSchema = z.object({
  name: z.string().trim().min(2, 'Add a product name first').max(200),
  category: z.string().trim().max(100).optional().default(''),
  brand: z.string().trim().max(100).optional().default(''),
  specifications: z
    .array(z.object({ key: z.string().trim().max(60), value: z.string().trim().max(200) }))
    .max(30)
    .optional()
    .default([]),
});

const shoppingAssistantSchema = z.object({
  question: z.string().trim().min(2, 'Please type a question').max(300),
});

module.exports = { productDescriptionSchema, shoppingAssistantSchema };
