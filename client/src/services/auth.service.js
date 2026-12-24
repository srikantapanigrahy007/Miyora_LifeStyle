import apiClient from './apiClient';
import { withRefreshLock } from '../utils/refreshLock';
import { API_BASE_URL, AUTH_AUDIENCE } from '../constants/config';

export const login = (payload) => apiClient.post('/auth/login', { ...payload, audience: AUTH_AUDIENCE }).then((r) => r.data);

export const register = (payload) => apiClient.post('/auth/register', payload).then((r) => r.data);

export const logout = () => apiClient.post('/auth/logout').then((r) => r.data);

export const refreshSession = () =>
  withRefreshLock(() => apiClient.post('/auth/refresh-token', { audience: AUTH_AUDIENCE })).then((r) => r.data);

export const fetchMe = () => apiClient.get('/auth/me').then((r) => r.data);

// Full-page navigation (not an XHR call) — the backend owns the entire OAuth redirect dance.
export const googleAuthUrl = `${API_BASE_URL}/auth/google?audience=${AUTH_AUDIENCE}`;
