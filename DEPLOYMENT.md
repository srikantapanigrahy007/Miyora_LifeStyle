# Deploying Miyora Lifestyle

This project is four separate deployable units sharing one MongoDB database:

| Unit | What it is | Where it goes | Local port |
|---|---|---|---|
| `server/` | Express API | **Render** (Web Service) | 5000 |
| `client/` | Customer storefront | **Vercel** (separate project) | 5173 |
| `admin-panel/` | Admin dashboard | **Vercel** (separate project) | 5174 |
| `seller-panel/` | Seller dashboard | **Vercel** (separate project) | 5175 |

Each frontend is its own Vercel project with its own URL — there is no single combined app to deploy. The backend doesn't know any frontend's URL until you tell it via environment variables (CORS + Google OAuth both depend on this), so **deploy the backend first**, then the three frontends, then come back and finish the backend's env vars once you have real frontend URLs.

Everything below assumes you're deploying from this repo as-is; no code changes are needed beyond what's already in the repo (see "Fixes already applied for deployment" at the bottom for what was changed and why).

---

## Before you start

You'll need accounts for:
- **MongoDB Atlas** (free M0 tier is enough) — Render doesn't provide a MongoDB database itself
- **Render** — hosts the API
- **Vercel** — hosts the three frontends
- **Google Cloud Console** — only if you want Google login to work in production (the app runs fine without it; `/auth/google` just 500s until configured)
- **Razorpay** — only if you want real payments to work in production (test-mode keys are fine)

---

## Part 1 — MongoDB Atlas

1. Create a free cluster.
2. Create a database user (username + password) — this goes in your connection string, not your app's login system.
3. Network Access → Add IP Address → **Allow Access from Anywhere** (`0.0.0.0/0`). Render's outbound IPs aren't static on the free plan, so this is the practical option unless you're on a paid Render plan with a static IP add-on.
4. Get your connection string (Atlas → Connect → Drivers): looks like
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/miyora-lifestyle?retryWrites=true&w=majority`
   Pick a real database name (e.g. `miyora-lifestyle`) — don't leave the `<database>` placeholder in.

You do **not** need to run the seed script against this database unless you specifically want the demo catalog/accounts in production — `npm run seed` (in `server/`) wipes and reseeds fake data, so only run it against a database you're fine resetting.

---

## Part 2 — Backend on Render

1. **New → Web Service** → connect this repo.
2. **Root Directory:** `server`
3. **Runtime:** Node
4. **Build Command:** `npm install`
5. **Start Command:** `npm start`
6. **Instance Type:** Free is fine to start (it will spin down on idle and cold-start on the next request — expect the first request after inactivity to take ~30–60s).

### Environment variables (Render → Environment)

Set these now with placeholder frontend URLs — you'll come back and fix `CUSTOMER_URL`/`SELLER_URL`/`ADMIN_URL` after Part 3.

| Key | Value | Notes |
|---|---|---|
| `NODE_ENV` | `production` | **Critical** — gates cookie security, error stack-trace exposure, and CORS/OAuth defaults. Render does not set this for you. |
| `MONGODB_URI` | your Atlas connection string | required |
| `JWT_SECRET` | a long random string | required — generate with `openssl rand -hex 32` |
| `JWT_REFRESH_SECRET` | a **different** long random string | required |
| `JWT_ACCESS_EXPIRY` | `15m` | optional, this is the default |
| `JWT_REFRESH_EXPIRY` | `7d` | optional, this is the default |
| `CUSTOMER_URL` | `https://<your-client-app>.vercel.app` | no trailing slash — used for exact CORS origin matching |
| `SELLER_URL` | `https://<your-seller-app>.vercel.app` | no trailing slash |
| `ADMIN_URL` | `https://<your-admin-app>.vercel.app` | no trailing slash |
| `GOOGLE_CLIENT_ID` | from Google Cloud Console | optional — omit and Google login just won't be offered |
| `GOOGLE_CLIENT_SECRET` | from Google Cloud Console | optional |
| `GOOGLE_CALLBACK_URL` | `https://miyora-lifestyle.vercel.app/api/v1/auth/google/callback` | storefront Google callback; must be registered in Google Cloud Console |
| `GOOGLE_SELLER_CALLBACK_URL` | `https://miyora-seller.vercel.app/api/v1/auth/google/callback` | seller panel Google callback; must be registered in Google Cloud Console |
| `TRUST_PROXY_HOPS` | `2` | requests reach the API through the Vercel rewrite and then Render's proxy |
| `RAZORPAY_KEY_ID` | from Razorpay dashboard | optional — omit and checkout just returns "payments not configured" |
| `RAZORPAY_KEY_SECRET` | from Razorpay dashboard | optional |

Deploy. Once it's live, confirm with:
```
curl https://<your-render-service>.onrender.com/health
```
should return `{"success":true,"message":"Miyora Lifestyle API is running"}`.

---

## Part 3 — Frontends on Vercel

Repeat this **three times** — once each for `client`, `admin-panel`, `seller-panel`. Each is a separate Vercel project pointing at the same repo.

1. **Add New → Project** → import this repo.
2. **Root Directory:** `client` (or `admin-panel` / `seller-panel`) — this is the setting that makes three separate projects out of one repo.
3. Framework preset: Vite (auto-detected). Build command `npm run build`, output directory `dist` (defaults are correct).
4. The `vercel.json` already in each of these folders has two rewrites: `/api/:path*` is proxied to `https://miyora-lifestyle.onrender.com/api/:path*`, and every other route falls back to `index.html` for React Router. The `/api` proxy makes the API look same-site to the browser, so the login cookie also works in Safari and on iPhone. Nothing to configure here, it's already in the repo.

`VITE_API_BASE_URL` must stay unset (or be `/api/v1`) on Vercel. If it points straight at the Render URL, requests skip the proxy and Safari/iPhone users get logged out on refresh. If you already set it to the Render URL earlier, remove it and redeploy.

### Environment variables per app

**`client`**
| Key | Value |
|---|---|
| `VITE_API_BASE_URL` | leave unset, or `/api/v1` |
| `VITE_SELLER_URL` | `https://miyora-seller.vercel.app` |

**`admin-panel`**
| Key | Value |
|---|---|
| `VITE_API_BASE_URL` | leave unset, or `/api/v1` |
| `VITE_CUSTOMER_URL` | `https://miyora-lifestyle.vercel.app` |
| `VITE_SELLER_URL` | `https://miyora-seller.vercel.app` |

**`seller-panel`**
| Key | Value |
|---|---|
| `VITE_API_BASE_URL` | leave unset, or `/api/v1` |
| `VITE_CUSTOMER_URL` | `https://miyora-lifestyle.vercel.app` |
| `VITE_ADMIN_URL` | `https://miyora-admin.vercel.app` |

Deploy all three. You now have three real `.vercel.app` URLs.

---

## Part 4 — Wire it back together

1. **Render → your service → Environment**: update `CUSTOMER_URL`, `SELLER_URL`, `ADMIN_URL` to the three real Vercel URLs from Part 3 (no trailing slash). Save — Render redeploys automatically.
2. **If using Google login** — Google Cloud Console → your OAuth client → Authorized redirect URIs → add both
   `https://miyora-lifestyle.vercel.app/api/v1/auth/google/callback` (matches `GOOGLE_CALLBACK_URL`)
   `https://miyora-seller.vercel.app/api/v1/auth/google/callback` (matches `GOOGLE_SELLER_CALLBACK_URL`)
   Each must match exactly, including scheme and no trailing slash.
3. **If using real payments** — switch `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` on Render from test to live keys when you're ready; nothing else needs to change.

---

## Post-deploy verification checklist

Run through this once everything above is live:

- [ ] `GET /health` on the Render URL returns `200`
- [ ] Customer app loads at its Vercel URL, home page renders products
- [ ] Register a new customer account, then refresh the page — you should stay logged in (this specifically exercises the cross-origin cookie fix below; if you get logged out on refresh, see Troubleshooting)
- [ ] Log in on the admin app with an admin account — a customer/seller account should be rejected
- [ ] Log in on the seller app with a seller account — an admin account should be rejected
- [ ] Directly load a deep link, e.g. `https://<client>.vercel.app/products` — should render the page, not 404 (SPA rewrite check)
- [ ] Add a product to cart and reach checkout (Razorpay order creation) if payments are configured
- [ ] Open browser devtools → Network on a login request — confirm no CORS error in the console
- [ ] From the admin app, open Reviews / Users / Orders — confirms admin↔API auth works end to end

---

## Fixes already applied for deployment

These were found and fixed during a deployment-readiness audit, before this guide was written — you don't need to do anything for these, they're just documented here so you understand what changed and why:

1. **`server/src/utils/cookie.js`** — the refresh-token cookie was `sameSite: 'strict'` unconditionally. That's fine in local dev (all three frontends and the API share `localhost`, just different ports), but in production the frontends and API are on genuinely different domains (Vercel vs Render). A `strict` cookie is never sent on that cross-site request, which would silently break "stay logged in" the moment this went live. Now `sameSite` is `'none'` (paired with `secure: true`, which was already conditional on `NODE_ENV=production`) in production, `'strict'` in dev.
2. **`server/src/app.js`** — `app.set('trust proxy', env.trustProxyHops)`, read from `TRUST_PROXY_HOPS` (default `1`). Render's reverse proxy adds an `X-Forwarded-For` header; without `trust proxy` set, `express-rate-limit` v8 throws a validation error on every request that has that header (a deliberate safeguard against spoofing your way around rate limits). Requests now pass through two proxies (the Vercel rewrite, then Render), so production uses `TRUST_PROXY_HOPS=2`; with `1`, every user would share Vercel's IP and hit the rate limits together.
3. **`client/vercel.json`, `admin-panel/vercel.json`, `seller-panel/vercel.json`** — the `/api` proxy rewrite to Render (for Safari/iPhone login), plus the SPA rewrite rule Vercel needs for React Router client-side routing. Without the SPA rule, a direct load or refresh on any route other than `/` 404s.
4. **`server/package.json`** — `engines.node: ">=20.19"` so Render provisions a compatible Node version.

## Troubleshooting

**Logged out immediately after refreshing the page in production, but login itself works.**
Almost always a `CUSTOMER_URL`/`SELLER_URL`/`ADMIN_URL` mismatch on Render (must be the *exact* Vercel origin, no trailing slash) or `NODE_ENV` not actually set to `production` on Render (check the Render dashboard, not just your local `.env` — Render doesn't default it for you).

**CORS error in the browser console.**
The `Origin` header of the failing request doesn't exactly match one of `CUSTOMER_URL`/`SELLER_URL`/`ADMIN_URL` on the backend. Check for a trailing slash, `http` vs `https`, or a custom domain that doesn't match what's set.

**A deep link like `/products/some-slug` 404s on Vercel.**
The `vercel.json` rewrite is missing or wasn't picked up — confirm it's present in that app's folder and redeploy.

**Every API request suddenly 500s after deploying.**
Check Render's logs for `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` — means `trust proxy` isn't set (already fixed in this repo, but relevant if you're troubleshooting a fork/modified copy).

**`/auth/google` returns 500.**
`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` aren't set on Render — expected if you haven't configured Google login. Set them, or don't show the Google button.

**Checkout says "payments are not configured".**
`RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` aren't set on Render.

**Render free-tier service feels slow on the first request.**
Expected — the free instance spins down after inactivity and cold-starts on the next request. Upgrade the instance type if this matters for your use case.

**Login/register starts returning 429 "Too many requests" while you're testing the freshly deployed site yourself.**
Expected, not a bug. The auth rate limiter is intentionally much stricter in production (20 requests/15min per IP) than in local dev (200/15min) — if you're manually clicking through login/register/Google-auth repeatedly against the live Render URL right after deploying, you can trip your own limit. Wait 15 minutes, or space out your manual QA passes.
