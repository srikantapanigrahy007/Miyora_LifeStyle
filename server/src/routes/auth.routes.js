const express = require('express');
const {
  register,
  login,
  refreshToken,
  logout,
  getMe,
  googleAuthRedirect,
  googleAuthCallback,
} = require('../controllers/auth.controller');
const validate = require('../middleware/validate.middleware');
const { registerSchema, loginSchema, refreshTokenSchema } = require('../validators/auth.validator');
const { protect } = require('../middleware/auth.middleware');
const { authLimiter } = require('../middleware/rateLimiter.middleware');

const router = express.Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh-token', validate(refreshTokenSchema), refreshToken);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

router.get('/google', authLimiter, googleAuthRedirect);
router.get('/google/callback', googleAuthCallback);

module.exports = router;
