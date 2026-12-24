const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const authService = require('../services/auth.service');
const googleService = require('../services/google.service');
const { REFRESH_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE_PATH, getRefreshCookieOptions } = require('../utils/cookie');
const {
  GOOGLE_STATE_COOKIE,
  GOOGLE_AUDIENCE_COOKIE,
  GOOGLE_OAUTH_PATH,
  generateState,
  getStateCookieOptions,
} = require('../utils/oauthState');

// Admin intentionally has no Google OAuth entry point this phase — only these two
// audiences may even start the flow. See auth.service.js for why 'seller' never
// creates an account and 'customer' behaves exactly as before.
const GOOGLE_AUDIENCES = ['customer', 'seller'];

function audienceRedirectUrl(audience) {
  return audience === 'seller' ? env.sellerUrl : env.customerUrl;
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    role: user.role,
    authProvider: user.authProvider,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
    // Only ever present on an account with a seller application attached (see
    // auth.service.js#registerUser) — lets the seller-panel's register page tell a
    // pending applicant apart from an immediately-usable account, without exposing
    // decidedBy or anything else internal.
    sellerApplication: user.sellerApplication ? { status: user.sellerApplication.status } : null,
  };
}

const register = catchAsync(async (req, res) => {
  const user = await authService.registerUser(req.body);
  const { accessToken, refreshToken } = await authService.issueTokens(user);

  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, getRefreshCookieOptions());
  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { user: sanitizeUser(user), accessToken },
  });
});

const login = catchAsync(async (req, res) => {
  const user = await authService.loginUser(req.body);
  const { accessToken, refreshToken } = await authService.issueTokens(user);

  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, getRefreshCookieOptions());
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { user: sanitizeUser(user), accessToken },
  });
});

const refreshToken = catchAsync(async (req, res) => {
  const token = req.cookies[REFRESH_TOKEN_COOKIE];
  if (!token) {
    throw new ApiError(401, 'Refresh token missing');
  }

  const { accessToken, refreshToken: newRefreshToken } = await authService.rotateRefreshToken(
    token,
    req.body?.audience
  );

  res.cookie(REFRESH_TOKEN_COOKIE, newRefreshToken, getRefreshCookieOptions());
  res.status(200).json({
    success: true,
    message: 'Token refreshed',
    data: { accessToken },
  });
});

const logout = catchAsync(async (req, res) => {
  await authService.logoutUser(req.user._id, req.cookies[REFRESH_TOKEN_COOKIE]);
  res.clearCookie(REFRESH_TOKEN_COOKIE, { path: REFRESH_TOKEN_COOKIE_PATH });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

const getMe = catchAsync(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Current user fetched',
    data: { user: sanitizeUser(req.user) },
  });
});

const googleAuthRedirect = catchAsync(async (req, res) => {
  const audience = GOOGLE_AUDIENCES.includes(req.query.audience) ? req.query.audience : 'customer';

  const state = generateState();
  res.cookie(GOOGLE_STATE_COOKIE, state, getStateCookieOptions());
  res.cookie(GOOGLE_AUDIENCE_COOKIE, audience, getStateCookieOptions());
  res.redirect(googleService.generateAuthUrl(state, audience));
});

// This endpoint is reached by a top-level browser navigation (Google redirects the
// browser here directly), never by an XHR/fetch call from the SPA — so on both
// success and failure it must redirect the browser back into the frontend rather
// than render a JSON body the user would otherwise stare at.
const googleAuthCallback = catchAsync(async (req, res) => {
  const { code, state, error } = req.query;
  const cookieState = req.cookies[GOOGLE_STATE_COOKIE];
  // Only ever trust the audience WE set in our own httpOnly cookie during the
  // redirect step above — never a query param, which would be attacker-controllable
  // at this stage.
  const audience = GOOGLE_AUDIENCES.includes(req.cookies[GOOGLE_AUDIENCE_COOKIE])
    ? req.cookies[GOOGLE_AUDIENCE_COOKIE]
    : 'customer';
  res.clearCookie(GOOGLE_STATE_COOKIE, { path: GOOGLE_OAUTH_PATH });
  res.clearCookie(GOOGLE_AUDIENCE_COOKIE, { path: GOOGLE_OAUTH_PATH });

  const redirectWithError = (reason) => res.redirect(`${audienceRedirectUrl(audience)}/login?googleError=${reason}`);

  if (error) {
    return redirectWithError('cancelled');
  }
  if (!code || !state || !cookieState || state !== cookieState) {
    return redirectWithError('invalid_request');
  }

  let payload;
  try {
    payload = await googleService.exchangeCodeAndVerify(code, audience);
  } catch (err) {
    return redirectWithError('verification_failed');
  }
  if (!payload?.email) {
    return redirectWithError('verification_failed');
  }

  const googleProfile = {
    googleId: payload.sub,
    email: payload.email,
    name: payload.name,
    avatarUrl: payload.picture,
    emailVerified: payload.email_verified,
  };

  let user;
  try {
    if (audience === 'seller') {
      // Never any path to ADMIN. AUTHORIZED is a real login; the other two outcomes
      // mean a seller application was just submitted/reopened or already exists —
      // neither of those issues a session (see below), so `user` stays unset then.
      const result = await authService.findSellerGoogleUser(googleProfile);
      if (result.status === 'AUTHORIZED') {
        user = result.user;
      } else {
        return res.redirect(`${audienceRedirectUrl(audience)}/login?sellerApplication=pending`);
      }
    } else {
      user = await authService.findOrCreateGoogleUser(googleProfile);
    }
  } catch (err) {
    return redirectWithError(audience === 'seller' ? 'not_authorized' : 'account_error');
  }

  const { refreshToken: newRefreshToken } = await authService.issueTokens(user);

  res.cookie(REFRESH_TOKEN_COOKIE, newRefreshToken, getRefreshCookieOptions());
  // No token of any kind goes in the URL — the httpOnly refresh cookie is now set,
  // so the frontend's normal auth bootstrap (POST /auth/refresh-token -> GET /auth/me)
  // picks up the session on load, exactly like a page refresh after email/password login.
  res.redirect(`${audienceRedirectUrl(audience)}/auth/google/callback`);
});

module.exports = { register, login, refreshToken, logout, getMe, googleAuthRedirect, googleAuthCallback };
