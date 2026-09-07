const { z } = require('zod');

const updateSellerOrderItemStatusSchema = z.object({
  itemStatus: z.enum(['PACKED', 'SHIPPED', 'DELIVERED']),
});

module.exports = { updateSellerOrderItemStatusSchema };
