import apiClient from './apiClient';
import { withRefreshLock } from '../utils/refreshLock';
import { AUTH_AUDIENCE } from '../constants/config';

// No register() export — admin accounts are never publicly self-registerable (see
// server/src/services/auth.service.js#registerUser, which can only ever assign
// CUSTOMER or SELLER). No Google OAuth export either — admin is email/password only
// this phase, by design (see server auth.controller.js's GOOGLE_AUDIENCES list).

export const login = (payload) => apiClient.post('/auth/login', { ...payload, audience: AUTH_AUDIENCE }).then((r) => r.data);

export const logout = () => apiClient.post('/auth/logout').then((r) => r.data);

export const refreshSession = () =>
  withRefreshLock(() => apiClient.post('/auth/refresh-token', { audience: AUTH_AUDIENCE })).then((r) => r.data);

export const fetchMe = () => apiClient.get('/auth/me').then((r) => r.data);
