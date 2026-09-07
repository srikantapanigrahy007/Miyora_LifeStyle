const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/, 'Enter a valid phone number')
    .optional(),
  role: z.enum(['CUSTOMER', 'SELLER']).optional(),
});

// `audience` names which frontend app is attempting the session, NOT what role the
// account has — the account's real role is always looked up server-side from the
// database and compared against this. 'customer' (or omitted) imposes no role
// restriction (anyone may use the storefront); 'seller'/'admin' require an EXACT
// role match, rejecting every other role including each other. See
// auth.service.js#assertAudienceAllowed.
const AUDIENCES = ['customer', 'seller', 'admin'];

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  audience: z.enum(AUDIENCES).optional(),
});

const refreshTokenSchema = z.object({
  audience: z.enum(AUDIENCES).optional(),
});

module.exports = { registerSchema, loginSchema, refreshTokenSchema, AUDIENCES };
