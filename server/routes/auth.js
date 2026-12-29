import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import {
  loginLimiter,
  registerLimiter,
  forgotPasswordLimiter,
} from '../middleware/rateLimit.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  validateBody,
} from '../utils/validators.js';
import {
  signAuthToken,
  getAuthCookieOptions,
  getClearCookieOptions,
  generateResetToken,
  hashResetToken,
} from '../utils/tokens.js';
import { sendPasswordResetEmail } from '../utils/email.js';

const router = Router();
const BCRYPT_ROUNDS = 12;

// POST /api/auth/register — Public STUDENT registration only
router.post('/register', registerLimiter, async (req, res, next) => {
  try {
    const parsed = validateBody(registerSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    const { name, email, password } = parsed.data;
    await connectDB();

    const existing = await User.findOne({ email }).select('_id');
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please sign in instead.',
        fieldErrors: { email: 'Email is already registered.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Hardcode role: 'student' — public signup can NEVER create teacher/admin accounts
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'student',
      lastLoginAt: new Date(),
    });

    // Default to persistent session for students registering
    const token = signAuthToken(user, true);
    res.cookie(env.jwtCookieName, token, getAuthCookieOptions(true));

    return res.status(201).json({
      success: true,
      message: 'Account created successfully! Welcome to JNV MISSIONS.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login — Sign in for Student, Teacher, and Admin
router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const parsed = validateBody(loginSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    const { email, password, rememberMe } = parsed.data;
    await connectDB();

    const user = await User.findOne({ email }).select('+passwordHash');

    // Constant-feeling generic failure message prevents email enumeration
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact the institute admin.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signAuthToken(user, rememberMe);
    res.cookie(env.jwtCookieName, token, getAuthCookieOptions(rememberMe));

    return res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie(env.jwtCookieName, getClearCookieOptions());
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
});

// GET /api/auth/me — also slides persistent sessions forward so kids stay signed in
router.get('/me', requireAuth, (req, res) => {
  if (req.authPayload?.rem !== false) {
    const refreshed = signAuthToken(req.user, true);
    res.cookie(env.jwtCookieName, refreshed, getAuthCookieOptions(true));
  }
  return res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

// POST /api/auth/forgot-password
router.post('/forgot-password', forgotPasswordLimiter, async (req, res, next) => {
  try {
    const parsed = validateBody(forgotPasswordSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    const { email } = parsed.data;
    await connectDB();

    // Always return the SAME generic response whether the account exists or not
    const genericResponse = {
      success: true,
      message: 'If an account exists for that email, a password reset link has been sent.',
    };

    const user = await User.findOne({ email, isActive: true });
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const { rawToken, tokenHash, expiresAt } = generateResetToken();
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = expiresAt;
    await user.save({ validateBeforeSave: false });

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        rawToken,
      });
    } catch (mailErr) {
      // Clear token if SMTP genuinely failed so DB isn't polluted
      user.resetPasswordTokenHash = null;
      user.resetPasswordExpiresAt = null;
      await user.save({ validateBeforeSave: false });
      console.error('[Email Error]', mailErr?.message || mailErr);
    }

    return res.status(200).json(genericResponse);
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', forgotPasswordLimiter, async (req, res, next) => {
  try {
    const parsed = validateBody(resetPasswordSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    const { token, password } = parsed.data;
    await connectDB();

    const tokenHash = hashResetToken(token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
      isActive: true,
    }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link is invalid or has expired. Please request a new one.',
      });
    }

    user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save({ validateBeforeSave: false });

    // Force fresh sign-in after password reset
    res.clearCookie(env.jwtCookieName, getClearCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully. Please sign in with your new password.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
