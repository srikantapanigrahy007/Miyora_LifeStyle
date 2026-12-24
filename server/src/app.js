const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const env = require('./config/env');
const routesV1 = require('./routes');
const { notFound, errorHandler } = require('./middleware/error.middleware');
const { generalLimiter } = require('./middleware/rateLimiter.middleware');
const sanitizeRequest = require('./middleware/sanitize.middleware');
const { razorpayWebhook } = require('./controllers/webhook.controller');

const app = express();

// Render puts one reverse proxy in front of this app. When the frontends proxy /api
// through a Vercel rewrite there is a second hop, so set TRUST_PROXY_HOPS=2 on Render
// then; otherwise every user would share Vercel's IP for rate limiting. Without this,
// express-rate-limit v8 throws a validation error the moment it sees an
// X-Forwarded-For header on a request (ERR_ERL_UNEXPECTED_X_FORWARDED_FOR — a
// safeguard against trivially spoofing your way around rate limits), and
// req.secure / the `secure` cookie flag can't correctly detect HTTPS behind the
// proxy either. Harmless in local dev, where no such header is ever present.
app.set('trust proxy', env.trustProxyHops);

app.use(helmet());

// Three separate frontend apps (customer/seller/admin), one backend — an allowlist
// of known origins rather than a single origin. The httpOnly refresh-token cookie
// itself needs no per-app split: it belongs to this backend's own origin and rides
// along on any of these origins' credentialed requests once CORS allows them.
// Trailing slashes stripped on both sides — a browser's Origin header never has
// one, but it's an easy typo to paste into Render's env vars (the same value with
// a trailing slash is correct for the frontends' own VITE_CUSTOMER_URL etc., so
// it's a natural copy-paste mistake here), and that mismatch would otherwise fail
// silently (CORS block, no error message pointing at the cause).
const stripTrailingSlash = (url) => url.replace(/\/+$/, '');
const allowedOrigins = [env.customerUrl, env.sellerUrl, env.adminUrl].map(stripTrailingSlash);
app.use(
  cors({
    origin: (origin, callback) => {
      // No Origin header (e.g. curl, server-to-server, same-origin) is allowed
      // through — CORS only ever restricts browser cross-origin requests anyway.
      // A disallowed origin gets `false`, not a thrown error — that just omits the
      // Access-Control-Allow-Origin header (so a real browser still can't read the
      // response) without turning every scan/probe into a noisy 500.
      callback(null, !origin || allowedOrigins.includes(stripTrailingSlash(origin)));
    },
    credentials: true,
  })
);
app.post('/api/v1/webhooks/razorpay', express.raw({ type: 'application/json', limit: '100kb' }), razorpayWebhook);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(sanitizeRequest);

if (env.nodeEnv !== 'production') {
  app.use(morgan('dev'));
}

app.use('/api', generalLimiter);

app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'Miyora Lifestyle API is running' });
});

app.use('/api/v1', routesV1);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
