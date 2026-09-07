const env = require('../config/env');
const parseDurationToMs = require('./parseDuration');

const REFRESH_TOKEN_COOKIE = 'refreshToken';
const REFRESH_TOKEN_COOKIE_PATH = '/api/v1/auth';

function getRefreshCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    // In dev all three frontends and the API share the same site (just different
    // localhost ports), so 'strict' works fine. In production they're on genuinely
    // different domains (e.g. Vercel vs Render) — a 'strict' cookie is NEVER sent on
    // that cross-site XHR/fetch call, silently breaking POST /auth/refresh-token
    // (and therefore session persistence) the moment this is deployed. 'none'
    // requires `secure: true`, which is already true in production (HTTPS on both
    // ends), so this is safe.
    sameSite: isProd ? 'none' : 'strict',
    path: REFRESH_TOKEN_COOKIE_PATH,
    maxAge: parseDurationToMs(env.jwt.refreshExpiry),
  };
}

module.exports = { REFRESH_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE_PATH, getRefreshCookieOptions };
