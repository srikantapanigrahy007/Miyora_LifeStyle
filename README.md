# Miyora Lifestyle

Miyora Lifestyle is a full-stack, multi-vendor e-commerce platform built with the MERN stack. Shoppers buy fashion, electronics, home, beauty and fitness products from several sellers in one store. It has one Express API and three React apps: a storefront, a seller panel and an admin panel.

## Live links

- **Storefront:** https://miyora-lifestyle.vercel.app
- **Admin panel:** https://miyora-admin.vercel.app
- **Seller panel:** https://miyora-seller.vercel.app

The backend runs on Render's free plan and sleeps when idle, so the first request can be slow (up to about a minute). Payments use Razorpay test mode, so no real money is charged.

## Features

**Shoppers**
- Browse by category and brand, with filters and sorting
- Search by product name, tag, brand or category
- Email and password login, or Google sign-in
- Cart, wishlist, saved addresses and Razorpay checkout
- Order tracking, cancellation with refund, returns within 7 days and a printable invoice
- Reviews and ratings for purchased products

**Sellers**
- Register as a seller, with admin approval
- Manage products, variants and stock
- Update the status of their own items in each order
- Sales dashboard and product reviews

**Admins**
- Dashboard with revenue, order, user and stock figures
- Manage users, sellers and seller applications
- Manage categories, brands, products and inventory
- Handle orders, refunds and returns
- Moderate reviews

## AI features

These use the Google Gemini API, called only from the backend.

- **Shopping assistant:** answers product questions and compares products using only the store's own data.
- **Review summary:** sums up customer reviews for products with at least 3 approved reviews.
- **Product description generator:** drafts a description that the seller can edit before saving.

The assistant chat also answers **order status questions** such as "where is my order". These use rule-based routing, not AI: the server recognises the question and reads the logged-in user's own orders from the database. Nothing is sent to Gemini.

Gemini's free plan has a request limit. When it is reached, the assistant falls back to a plain list of matching products.

On Gemini's free tier, Google may use requests to improve its products, so shoppers should not type personal details into the assistant.

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, TanStack Query, Zustand, Axios, Recharts (admin panel)
- **Backend:** Node.js, Express 5, MongoDB with Mongoose, Zod, JWT
- **Services:** Razorpay (test mode), Google OAuth, Google Gemini API
- **Security:** rotating refresh tokens in httpOnly cookies, role-based access, rate limiting, Helmet, signature-verified payment webhook
- **Hosting:** Vercel (frontends), Render (API), MongoDB Atlas (database)

## Run locally

You need Node.js 20.19 or newer and a MongoDB database.

1. Copy `.env.example` to `.env` in `server`, `client`, `admin-panel` and `seller-panel`, then fill in your own values.
2. In each of the four folders, in its own terminal, run:

```bash
npm install
npm run dev
```

| App | Folder | Local address |
|---|---|---|
| API | `server` | http://localhost:5000 |
| Storefront | `client` | http://localhost:5173 |
| Admin panel | `admin-panel` | http://localhost:5174 |
| Seller panel | `seller-panel` | http://localhost:5175 |

To load sample data, run `npm run seed` in `server`. It writes to the database in `MONGODB_URI`, so use a development database only.

### Environment variables

**`server` (required)**
- `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`

**`server` (optional, or needed only for that feature)**
- General: `NODE_ENV`, `PORT`, `CUSTOMER_URL`, `SELLER_URL`, `ADMIN_URL`, `SERVER_URL`, `TRUST_PROXY_HOPS`, `JWT_ACCESS_EXPIRY`, `JWT_REFRESH_EXPIRY`
- Google sign-in: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `GOOGLE_SELLER_CALLBACK_URL`
- Payments: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- AI features: `GEMINI_API_KEY`, `GEMINI_MODEL`
- Sample data: `SEED_ADMIN_PASSWORD`, `SEED_SELLER_FASHION_PASSWORD`, `SEED_SELLER_ELECTRONICS_PASSWORD`, `SEED_CUSTOMER_PASSWORD`

**Frontends**
- `client`: `VITE_API_BASE_URL`, `VITE_SELLER_URL`
- `admin-panel`: `VITE_API_BASE_URL`, `VITE_CUSTOMER_URL`, `VITE_SELLER_URL`
- `seller-panel`: `VITE_API_BASE_URL`, `VITE_CUSTOMER_URL`, `VITE_ADMIN_URL`

For hosting steps, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Tests

```bash
cd server
npm install
npm test
```

There are 22 tests, using Node's built-in test runner. They run offline and need no database, API keys or `.env` file. They cover:

- Order privacy: shoppers can only look up their own orders
- Login checks for order questions
- Telling order questions apart from product questions
- Reading price limits such as "under 1.5 lakh"
- Search word handling, such as "smart phone" and "laptops"
- Reading battery capacity from product specifications

## Known limitations

- The first request is slow when the free backend has been idle.
- AI answers depend on Gemini's free request limit.
- The assistant treats each question separately and does not remember earlier messages.
- The assistant shows the overall order status, which can be behind the status a seller sets on an item. The order page shows both.
- Product images are added by URL; there is no file upload.
- There are no email features, such as email verification or password reset.
- The invoice is a simple order invoice, not a GST tax invoice.
- Automated tests cover only part of the server. There are no frontend tests yet.

## Screenshots

| Storefront | Products |
|---|---|
| ![Storefront home page](docs/screenshots/storefront-home.png) | ![Products on the storefront](docs/screenshots/product-page.png) |

| Shopping assistant | Order details |
|---|---|
| ![Shopping assistant](docs/screenshots/shopping-assistant.png) | ![Order details](docs/screenshots/order-details.png) |

| Seller panel | Admin panel |
|---|---|
| ![Seller dashboard](docs/screenshots/seller-dashboard.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |
