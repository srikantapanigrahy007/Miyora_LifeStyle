export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1');

// Which frontend app this is, for the backend's audience-gated login/refresh (see
// server/src/services/auth.service.js#assertAudienceAllowed). This never grants a
// role — the backend independently checks the account's real role against it.
export const AUTH_AUDIENCE = 'seller';

// Sibling apps — only ever used for a hard `window.location` navigation (React
// Router can't route across origins), e.g. when a non-seller lands here, or a
// "view storefront" link. Never used for API calls.
export const CUSTOMER_URL = import.meta.env.VITE_CUSTOMER_URL || 'http://localhost:5173';
export const ADMIN_URL = import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174';

export const BRAND_NAME = 'Miyora Lifestyle';
