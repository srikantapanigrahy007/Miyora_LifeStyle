const crypto = require('crypto');
const env = require('../config/env');

const GOOGLE_STATE_COOKIE = 'google_oauth_state';
// Which frontend app initiated the flow — set in our own httpOnly cookie at
// /auth/google time, read back at /auth/google/callback time. Never trust an
// audience value from anywhere else (e.g. a query param at callback time would be
// attacker-controllable); this cookie is the only source of truth for it.
const GOOGLE_AUDIENCE_COOKIE = 'google_oauth_audience';
const GOOGLE_OAUTH_PATH = '/api/v1/auth/google';

function generateState() {
  return crypto.randomBytes(24).toString('hex');
}

function getStateCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    // 'lax' (not 'strict') so the cookie still rides along on the top-level
    // redirect Google sends the browser back to our callback with.
    sameSite: 'lax',
    path: GOOGLE_OAUTH_PATH,
    maxAge: 5 * 60 * 1000,
  };
}

module.exports = {
  GOOGLE_STATE_COOKIE,
  GOOGLE_AUDIENCE_COOKIE,
  GOOGLE_OAUTH_PATH,
  generateState,
  getStateCookieOptions,
};
