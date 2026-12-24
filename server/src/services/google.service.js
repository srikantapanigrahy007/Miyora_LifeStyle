const { OAuth2Client } = require('google-auth-library');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function getCallbackUrl(audience) {
  return audience === 'seller' ? env.google.sellerCallbackUrl : env.google.callbackUrl;
}

function getClient(audience) {
  if (!env.google.clientId || !env.google.clientSecret) {
    throw new ApiError(500, 'Google OAuth is not configured on this server');
  }
  return new OAuth2Client(env.google.clientId, env.google.clientSecret, getCallbackUrl(audience));
}

function generateAuthUrl(state, audience) {
  const client = getClient(audience);
  return client.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    state,
    prompt: 'select_account',
  });
}

// Exchanges the authorization code for tokens, then cryptographically verifies the
// ID token against Google's public keys and our own client ID (audience) — the
// returned payload is trustworthy; nothing from the raw client request is used.
async function exchangeCodeAndVerify(code, audience) {
  const client = getClient(audience);

  let tokens;
  try {
    ({ tokens } = await client.getToken({ code, redirect_uri: getCallbackUrl(audience) }));
  } catch (err) {
    throw new ApiError(401, 'Failed to exchange Google authorization code');
  }

  if (!tokens.id_token) {
    throw new ApiError(401, 'Google did not return an identity token');
  }

  let ticket;
  try {
    ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: env.google.clientId });
  } catch (err) {
    throw new ApiError(401, 'Google identity token verification failed');
  }

  return ticket.getPayload();
}

module.exports = { generateAuthUrl, exchangeCodeAndVerify };
