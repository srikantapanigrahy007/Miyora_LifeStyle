# Miyora Lifestyle

**Everything That Fits Your Life.**

A multi-vendor, multi-category lifestyle e-commerce platform built with the MERN stack. It has one Express API and three separate React apps: a customer storefront, a seller panel and an admin panel.

## Live demo

| App | URL |
|---|---|
| Customer storefront | https://miyora-lifestyle.vercel.app |
| Seller panel | https://miyora-seller.vercel.app |
| Admin panel | https://miyora-admin.vercel.app |
| API (Render) | https://miyora-lifestyle.onrender.com |

Payments run in Razorpay **test mode**, so no real money is charged. The free Render backend sleeps when idle, so the first request can take up to a minute.

## Features

### Customer storefront (`client/`)
- Browse by category and brand, search, filters and product pages with variants
- Email/password and Google sign-in, staying signed in on up to 5 devices
- Cart, wishlist, saved addresses and Razorpay checkout
- Order tracking with per-item status set by each seller
- Cancel a paid order before anything is packed, with an automatic full refund
- Confirm delivery, then request a return within 7 days
- Printable order invoice ("Print / Save as PDF")
- Reviews and ratings for purchased products
- AI summary of reviews on products with 3 or more approved reviews
- AI shopping assistant chat that only recommends products from the store

### Seller panel (`seller-panel/`)
- Seller registration with admin approval (email or Google)
- Product and variant management, and stock levels
- "Generate description" button that drafts product copy with AI for the seller to edit
- Orders containing the seller's items, with forward-only item status (packed, shipped, delivered)
- Reviews on the seller's products and a sales dashboard

### Admin panel (`admin-panel/`)
- Dashboard with revenue and order statistics
- Users, sellers and seller applications
- Categories, brands, products and inventory with a low-stock filter
- Orders with forward-only status updates and filters for returns
- Payment review tools: "Retry stock" and "Refund and cancel"
- Return approval, marking a return received (which refunds and restocks), and refund retry or status check
- Review moderation

### Backend (`server/`)
- REST API at `/api/v1` with JWT access tokens and rotating httpOnly refresh cookies
- Role-based access for customers, sellers and admins
- Razorpay payments, refunds and a signature-verified webhook (`/api/v1/webhooks/razorpay`)
- Stock is deducted once per item even when payment confirmations arrive at the same time
- Gemini API calls for the AI features, with rate limiting and friendly fallbacks
- Input validation with Zod, Helmet, CORS allowlist, request sanitising and rate limits

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, TanStack Query, Zustand, Axios, React Router
- **Backend:** Node.js, Express 5, MongoDB with Mongoose, Zod, JSON Web Tokens
- **Services:** Razorpay (test mode), Google OAuth, Google Gemini API (free tier)
- **Hosting:** Vercel (frontends), Render (API), MongoDB Atlas (database)

## Project structure

```text
miyora-lifestyle/
├── server/         Express API (port 5000)
├── client/         Customer storefront (port 5173)
├── admin-panel/    Admin panel (port 5174)
└── seller-panel/   Seller panel (port 5175)
```

## Running locally

You need Node.js 20.19 or newer and a MongoDB database (local MongoDB or a free MongoDB Atlas cluster).

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
npm run seed
npm run dev
```

Fill in `.env` before running. `npm run seed` is optional and loads sample categories, brands, products and users; it needs the `SEED_*` password variables. Check that the API is up at `http://localhost:5000/health`.

Other script: `npm run reset-passwords` resets the seeded accounts to the `SEED_*` passwords.

### 2. Frontends

Run each app in its own terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Repeat for `admin-panel` and `seller-panel`. The backend must be running for any app to load data.

## Environment variables

Copy each `.env.example` to `.env` and fill in your own values. Never commit `.env` files.

### `server/.env`

| Variable | Purpose |
|---|---|
| `NODE_ENV`, `PORT` | Environment and API port |
| `CUSTOMER_URL`, `SELLER_URL`, `ADMIN_URL` | Frontend URLs for CORS and redirects |
| `SERVER_URL` | Public URL of the API |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET`, `JWT_ACCESS_EXPIRY` | Access token signing secret and lifetime |
| `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRY` | Refresh token signing secret and lifetime |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth credentials |
| `GOOGLE_CALLBACK_URL` | Google callback for the storefront |
| `GOOGLE_SELLER_CALLBACK_URL` | Google callback for the seller panel (optional locally) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay test mode keys |
| `RAZORPAY_WEBHOOK_SECRET` | Secret for verifying Razorpay webhooks |
| `TRUST_PROXY_HOPS` | Proxy hops in front of the API (2 when behind the Vercel rewrite) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini API key and model for the AI features |
| `SEED_ADMIN_PASSWORD`, `SEED_SELLER_FASHION_PASSWORD`, `SEED_SELLER_ELECTRONICS_PASSWORD`, `SEED_CUSTOMER_PASSWORD` | Passwords for seeded accounts |

### Frontend `.env` files

| App | Variables |
|---|---|
| `client` | `VITE_API_BASE_URL`, `VITE_SELLER_URL` |
| `admin-panel` | `VITE_API_BASE_URL`, `VITE_CUSTOMER_URL`, `VITE_SELLER_URL` |
| `seller-panel` | `VITE_API_BASE_URL`, `VITE_CUSTOMER_URL`, `VITE_ADMIN_URL` |

On Vercel, leave `VITE_API_BASE_URL` unset (or set it to `/api/v1`) so requests go through the `/api` rewrite in each app's `vercel.json`.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for step-by-step Render, Vercel, Google OAuth and Razorpay setup.

## Notes

- The invoice is a simple order invoice, not a GST tax invoice.
- The AI features send product details, review text and shopper questions to Gemini, without account details. Users should not type personal information into the shopping assistant. The Gemini free tier has rate limits and Google may use free-tier requests to improve its products.
