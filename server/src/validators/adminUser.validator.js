const { z } = require('zod');

const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

const updateUserRoleSchema = z.object({
  role: z.enum(['CUSTOMER', 'SELLER', 'ADMIN']),
});

const rejectSellerApplicationSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

module.exports = { updateUserStatusSchema, updateUserRoleSchema, rejectSellerApplicationSchema };
