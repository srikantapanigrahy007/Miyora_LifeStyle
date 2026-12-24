const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('./token.service');

// The backend is the sole authority on role — `audience` only says which frontend
// app is asking, never what role the account has. 'customer' (or no audience at
// all, e.g. a legacy/generic caller) is open to any authenticated role, since
// anyone may browse the storefront. 'seller'/'admin' require an EXACT match; a
// customer or a seller both get the same rejection from the admin panel, and an
// admin gets rejected from the seller panel too — no role may borrow another
// role's app just because it's "higher" in some hierarchy.
function assertAudienceAllowed(user, audience) {
  if (!audience || audience === 'customer') return;
  if (audience === 'seller' && user.role !== 'SELLER') {
    if (user.sellerApplication?.status === 'PENDING') {
      throw new ApiError(403, 'Your seller application is still under review. We will let you know once an admin has approved it.');
    }
    if (user.sellerApplication?.status === 'REJECTED') {
      const reason = user.sellerApplication.rejectionReason;
      throw new ApiError(
        403,
        `Your seller application was not approved.${reason ? ` ${reason}` : ''} You're welcome to apply again.`
      );
    }
    throw new ApiError(403, 'This account does not have seller access.');
  }
  if (audience === 'admin' && user.role !== 'ADMIN') {
    throw new ApiError(403, 'This account does not have admin access.');
  }
}

// Requesting role:'SELLER' never grants it immediately — it creates a normal
// CUSTOMER account with a PENDING seller application attached instead. The account
// only actually becomes a SELLER once an admin approves it (see
// adminUser.service.js#approveSellerApplication). An admin directly promoting
// someone via the Users page (updateUserRole) still bypasses this entirely, exactly
// as before.
async function registerUser({ name, email, password, phone, role }) {
  const existing = await User.findOne({ email }).select('+password');
  const wantsSellerAccess = role === 'SELLER';

  if (existing) {
    if (wantsSellerAccess && existing.role === 'CUSTOMER' && existing.sellerApplication?.status === 'PENDING') {
      throw new ApiError(409, 'You already have a pending seller application. Please wait for it to be reviewed.');
    }

    // Re-apply path: someone previously rejected (or who never applied) submits
    // this same form again with their correct existing password — reopen THEIR
    // account's application instead of failing with a duplicate-account error.
    // Requires proving ownership via password, exactly like a normal login would;
    // a wrong password (or any other combination below) falls through to the
    // generic "already exists" rejection, same as before this feature existed.
    const canReapply =
      wantsSellerAccess &&
      existing.role === 'CUSTOMER' &&
      existing.authProvider === 'local' &&
      (!existing.sellerApplication || existing.sellerApplication.status === 'REJECTED') &&
      (await existing.comparePassword(password));

    if (!canReapply) {
      // A Google-authenticated account has no password for this form to check —
      // point them at the one mechanism that actually can prove they own it
      // (see findSellerGoogleUser below) instead of a dead-end error.
      const isReapplyEligibleGoogleAccount =
        wantsSellerAccess &&
        existing.role === 'CUSTOMER' &&
        existing.authProvider === 'google' &&
        (!existing.sellerApplication || existing.sellerApplication.status === 'REJECTED');
      if (isReapplyEligibleGoogleAccount) {
        throw new ApiError(409, 'This email is linked to a Google account. Use "Continue with Google" below to apply instead.');
      }
      throw new ApiError(409, 'An account with this email already exists');
    }

    existing.sellerApplication = { status: 'PENDING', appliedAt: new Date() };
    await existing.save({ validateBeforeSave: false });
    return existing;
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: 'CUSTOMER',
    sellerApplication: wantsSellerAccess ? { status: 'PENDING', appliedAt: new Date() } : null,
  });
  return user;
}

async function loginUser({ email, password, audience }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user || user.authProvider !== 'local' || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account has been disabled');
  }
  assertAudienceAllowed(user, audience);
  return user;
}

const MAX_SESSIONS = 5;

async function issueTokens(user) {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  await User.updateOne(
    { _id: user._id },
    { $push: { refreshTokenHashes: { $each: [hashToken(refreshToken)], $slice: -MAX_SESSIONS } } }
  );
  return { accessToken, refreshToken };
}

async function rotateRefreshToken(oldToken, audience) {
  let payload;
  try {
    payload = verifyRefreshToken(oldToken);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  // Each device keeps its own session (up to MAX_SESSIONS). An unknown token is just
  // rejected; it never revokes the user's other sessions.
  const oldHash = hashToken(oldToken);
  const user = await User.findById(payload.sub).select('+refreshTokenHashes');
  if (!user || !user.refreshTokenHashes.includes(oldHash)) {
    throw new ApiError(401, 'Invalid refresh token, please log in again');
  }

  // A wrong-audience refresh (e.g. a customer's session cookie reaching the seller
  // panel's bootstrap call) is treated exactly like an invalid refresh token — the
  // wrong app should see "not logged in", not a flash of someone else's account
  // before its own role guard redirects away.
  if (audience && audience !== 'customer' && user.role !== audience.toUpperCase()) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  const result = await User.updateOne(
    { _id: user._id, refreshTokenHashes: oldHash },
    { $set: { 'refreshTokenHashes.$': hashToken(refreshToken) } }
  );
  if (result.modifiedCount === 0) {
    throw new ApiError(401, 'Invalid refresh token, please log in again');
  }
  return { accessToken, refreshToken };
}

async function logoutUser(userId, refreshToken) {
  if (!refreshToken) return;
  await User.updateOne({ _id: userId }, { $pull: { refreshTokenHashes: hashToken(refreshToken) } });
}

function secureAccountBeforeGoogleLink(user, emailVerified) {
  if (!emailVerified) {
    throw new ApiError(403, 'Your Google email address is not verified');
  }
  if (user.role === 'CUSTOMER' && user.authProvider === 'local' && !user.isEmailVerified) {
    user.password = undefined;
    user.refreshTokenHashes = [];
    user.authProvider = 'google';
  }
}

// googleProfile must already be a verified Google ID-token payload (see google.service.js) —
// never pass through unverified data supplied directly by the client.
async function findOrCreateGoogleUser(googleProfile) {
  const { googleId, email, name, avatarUrl, emailVerified } = googleProfile;

  if (!googleId || !email) {
    throw new ApiError(400, 'Google account is missing required profile information');
  }

  let user = await User.findOne({ googleId });
  if (user) {
    if (!user.isActive) {
      throw new ApiError(403, 'This account has been disabled');
    }
    return user;
  }

  user = await User.findOne({ email });
  if (user) {
    if (!user.isActive) {
      throw new ApiError(403, 'This account has been disabled');
    }
    secureAccountBeforeGoogleLink(user, emailVerified);
    user.googleId = googleId;
    if (emailVerified && !user.isEmailVerified) {
      user.isEmailVerified = true;
    }
    if (!user.avatar?.url && avatarUrl) {
      user.avatar.url = avatarUrl;
    }
    await user.save({ validateBeforeSave: false });
    return user;
  }

  user = await User.create({
    name: name || email.split('@')[0],
    email,
    googleId,
    authProvider: 'google',
    isEmailVerified: !!emailVerified,
    role: 'CUSTOMER',
    avatar: { url: avatarUrl || '', publicId: '' },
  });
  return user;
}

// Seller-panel's Google sign-in. Google OAuth still must never GRANT seller access
// by itself — it only ever does one of three things, returned as a tagged result
// rather than a bare user so the caller can never accidentally treat an
// application as a login:
//   - AUTHORIZED: the Google identity already belongs to a real SELLER account —
//     logs them in, exactly as before.
//   - APPLICATION_PENDING / APPLICATION_SUBMITTED: the identity belongs to (or, for
//     SUBMITTED with no prior account, becomes) a CUSTOMER with a PENDING seller
//     application attached — mirrors registerUser's local-password path exactly,
//     just using Google's own verified identity as proof of ownership instead of a
//     password (there is none to check for a Google account). No tokens are ever
//     issued for either of these — see auth.controller.js#googleAuthCallback.
// An ADMIN identity, or an inactive account, is still a hard rejection either way.
async function findSellerGoogleUser(googleProfile) {
  const { googleId, email, name, emailVerified, avatarUrl } = googleProfile;

  if (!googleId || !email) {
    throw new ApiError(400, 'Google account is missing required profile information');
  }

  let user = await User.findOne({ googleId });
  let foundByEmail = false;
  if (!user) {
    user = await User.findOne({ email });
    foundByEmail = Boolean(user);
  }

  if (user) {
    if (!user.isActive) {
      throw new ApiError(403, 'This account has been disabled');
    }

    if (!['SELLER', 'CUSTOMER'].includes(user.role)) {
      throw new ApiError(403, 'This Google account is not linked to an authorized seller account.');
    }

    if (foundByEmail) {
      secureAccountBeforeGoogleLink(user, emailVerified);
      user.googleId = googleId;
      if (emailVerified) user.isEmailVerified = true;
      await user.save({ validateBeforeSave: false });
    }

    if (user.role === 'SELLER') {
      if (!user.googleId) {
        user.googleId = googleId;
        if (emailVerified && !user.isEmailVerified) user.isEmailVerified = true;
        if (!user.avatar?.url && avatarUrl) user.avatar.url = avatarUrl;
        await user.save({ validateBeforeSave: false });
      }
      return { status: 'AUTHORIZED', user };
    }

    // Never ADMIN — same rule as every other seller-access path in this file.
    if (user.role !== 'CUSTOMER') {
      throw new ApiError(403, 'This Google account is not linked to an authorized seller account.');
    }

    if (user.sellerApplication?.status === 'PENDING') {
      return { status: 'APPLICATION_PENDING' };
    }

    user.sellerApplication = { status: 'PENDING', appliedAt: new Date() };
    if (!user.googleId) user.googleId = googleId;
    if (emailVerified && !user.isEmailVerified) user.isEmailVerified = true;
    await user.save({ validateBeforeSave: false });
    return { status: 'APPLICATION_SUBMITTED' };
  }

  // No account at all for this Google identity — create one exactly like
  // registerUser does for a brand-new local-password applicant: a normal CUSTOMER
  // account with a PENDING seller application, never immediately SELLER.
  await User.create({
    name: name || email.split('@')[0],
    email,
    googleId,
    authProvider: 'google',
    isEmailVerified: !!emailVerified,
    role: 'CUSTOMER',
    avatar: { url: avatarUrl || '', publicId: '' },
    sellerApplication: { status: 'PENDING', appliedAt: new Date() },
  });
  return { status: 'APPLICATION_SUBMITTED' };
}

module.exports = {
  registerUser,
  loginUser,
  issueTokens,
  rotateRefreshToken,
  logoutUser,
  findOrCreateGoogleUser,
  findSellerGoogleUser,
};
