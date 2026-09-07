const { z } = require('zod');

const addressFields = {
  label: z.string().trim().max(40).optional(),
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, 'Enter a valid phone number'),
  line1: z.string().trim().min(3, 'Address line 1 is required').max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  postalCode: z
    .string()
    .trim()
    .regex(/^[0-9]{4,10}$/, 'Enter a valid postal code'),
  country: z.string().trim().min(2).max(60).optional(),
  isDefault: z.boolean().optional(),
};

const createAddressSchema = z.object(addressFields);
const updateAddressSchema = z.object(addressFields).partial();

module.exports = { createAddressSchema, updateAddressSchema };
