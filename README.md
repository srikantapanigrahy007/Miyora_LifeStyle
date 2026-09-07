# Miyora Lifestyle

**Everything That Fits Your Life.**

A multi-brand, multi-category lifestyle e-commerce platform (MERN stack).

## Status

- ✅ Backend: authentication (JWT + Google OAuth), catalog (categories/brands/products)
- ✅ Frontend: customer storefront (browsing, search, product details) — `client/`
- ⬜ Cart, wishlist, checkout, orders, reviews, coupons, dashboards, AI — not yet implemented

## Structure

```text
miyora-lifestyle/
├── client/   React + Vite storefront — run instructions below
├── server/   Express API — run instructions below
```

## Running the backend

```bash
cd server
npm install
cp .env.example .env   # fill in MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET (+ GOOGLE_* for OAuth)
npm run seed            # optional: loads realistic dev categories/brands/products/users
npm run dev
```

Health check: `GET http://localhost:5000/health`

## Running the frontend

```bash
cd client
npm install
cp .env.example .env   # VITE_API_BASE_URL, defaults to http://localhost:5000/api/v1
npm run dev
```

Open `http://localhost:5173`. The backend must be running for the storefront to load any data.
