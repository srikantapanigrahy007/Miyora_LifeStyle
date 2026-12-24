import apiClient from './apiClient';
import { withRefreshLock } from '../utils/refreshLock';
import { API_BASE_URL, AUTH_AUDIENCE } from '../constants/config';

export const login = (payload) => apiClient.post('/auth/login', { ...payload, audience: AUTH_AUDIENCE }).then((r) => r.data);

// role is always forced to SELLER here, never left to the caller — this panel only
// ever creates seller accounts (see server's auth.service.js#registerUser, which
// only lets a public registration self-assign CUSTOMER or SELLER, never ADMIN).
export const register = (payload) =>
  apiClient.post('/auth/register', { ...payload, role: 'SELLER' }).then((r) => r.data);

export const logout = () => apiClient.post('/auth/logout').then((r) => r.data);

export const refreshSession = () =>
  withRefreshLock(() => apiClient.post('/auth/refresh-token', { audience: AUTH_AUDIENCE })).then((r) => r.data);

export const fetchMe = () => apiClient.get('/auth/me').then((r) => r.data);

// Full-page navigation (not an XHR call) — the backend owns the entire OAuth
// redirect dance. For this audience it either logs in an already-authorized SELLER
// account, or submits/reopens a PENDING seller application for the underlying
// CUSTOMER identity — it never grants seller access by itself either way (see
// server/src/services/auth.service.js#findSellerGoogleUser).
export const googleAuthUrl = `${API_BASE_URL}/auth/google?audience=${AUTH_AUDIENCE}`;
