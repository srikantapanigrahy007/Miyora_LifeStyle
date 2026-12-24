const rateLimit = require('express-rate-limit');
const env = require('../config/env');

// In dev, every request — a developer's own manual testing AND any automated
// testing against localhost — shares one IP (127.0.0.1), and therefore one bucket.
// A limit sized for "protect a public production login endpoint from brute force"
// is easy to exhaust just by testing normally, locking out a real login attempt
// with no attacker involved. Only production needs the strict limit; dev gets a
// much larger one so the limiter stays effectively a no-op during normal use.
const isProd = env.nodeEnv === 'production';

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 300 : 3000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again later' },
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'You have used the AI features a lot. Please try again in a few minutes.' },
});

module.exports = { generalLimiter, authLimiter, aiLimiter };
