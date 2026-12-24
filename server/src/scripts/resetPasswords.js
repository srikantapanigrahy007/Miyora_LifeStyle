require('dotenv').config();
const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');

const ACCOUNTS = {
  'admin@miyora.dev': 'SEED_ADMIN_PASSWORD',
  'seller.fashion@miyora.dev': 'SEED_SELLER_FASHION_PASSWORD',
  'seller.electronics@miyora.dev': 'SEED_SELLER_ELECTRONICS_PASSWORD',
  'customer@miyora.dev': 'SEED_CUSTOMER_PASSWORD',
};

async function run() {
  const weak = Object.values(ACCOUNTS).filter((name) => (process.env[name] || '').length < 10);
  if (weak.length > 0) {
    throw new Error(`Set these to at least 10 characters: ${weak.join(', ')}`);
  }

  await mongoose.connect(env.mongoUri);
  console.log(`Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

  for (const [email, name] of Object.entries(ACCOUNTS)) {
    const user = await User.findOne({ email }).select('+password +refreshTokenHashes');
    if (!user) {
      console.log(`Not found: ${email}`);
      continue;
    }
    user.password = process.env[name];
    user.refreshTokenHashes = [];
    await user.save({ validateBeforeSave: false });
    console.log(`Password reset: ${email}`);
  }
}

run()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
