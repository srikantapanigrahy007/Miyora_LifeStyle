export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1');

// Which frontend app this is, for the backend's audience-gated login/refresh (see
// server/src/services/auth.service.js#assertAudienceAllowed). 'customer' imposes no
// role restriction server-side (anyone may use the storefront) — sent explicitly
// anyway so all three apps follow the same pattern consistently.
export const AUTH_AUDIENCE = 'customer';

export const BRAND_NAME = 'Miyora Lifestyle';
export const BRAND_TAGLINE = 'Everything That Fits Your Life.';

// The seller-panel is a separate app (see the migration report) — only ever used
// for a plain cross-origin <a> link (e.g. the footer's "Become a Seller"), never
// for an API call or a react-router <Link>, which can't route across origins.
export const SELLER_URL = import.meta.env.VITE_SELLER_URL || 'http://localhost:5175';
