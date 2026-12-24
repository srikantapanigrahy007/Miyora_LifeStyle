require('dotenv').config();
const mongoose = require('mongoose');
const env = require('../config/env');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { markOrderPaid } = require('../services/order.service');

async function readStock(order) {
  const rows = [];
  for (const item of order.items) {
    const product = await Product.findById(item.product);
    const variant = item.variantId ? product?.variants.id(item.variantId) : null;
    rows.push({ sku: item.sku, quantity: item.quantity, stock: variant ? variant.stock : product?.stock });
  }
  return rows;
}

async function run() {
  const orderId = process.argv[2];
  if (!orderId || !mongoose.isValidObjectId(orderId)) {
    console.log('Usage: npm run test-double-payment -- <orderId of an UNPAID test order>');
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri);
  const order = await Order.findById(orderId);
  if (!order) throw new Error('Order not found');
  if (order.paymentStatus === 'PAID') throw new Error('Pick an order that is not paid yet');

  console.log('Stock before:', await readStock(order));

  const fakePaymentId = `pay_test_${Date.now()}`;
  const results = await Promise.all([
    markOrderPaid(order._id, { razorpayPaymentId: fakePaymentId }),
    markOrderPaid(order._id, { razorpayPaymentId: fakePaymentId }),
  ]);

  console.log('Calls that processed the payment:', results.filter(Boolean).length, '(expected 1)');
  console.log('Stock after:', await readStock(order));
  console.log('Each item should have dropped by its quantity exactly once.');

  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error(err.message);
  await mongoose.disconnect();
  process.exit(1);
});
