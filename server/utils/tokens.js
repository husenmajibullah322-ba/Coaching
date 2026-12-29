import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env, getJwtSecret } from '../config/env.js';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
// Browser spec max persistent cookie lifetime is 400 days; paired with sliding refresh on /me
const MAX_COOKIE_MS = 400 * 24 * 60 * 60 * 1000;

export function signAuthToken(user, rememberMe = true) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      rem: Boolean(rememberMe),
    },
    getJwtSecret(),
    {
      expiresIn: rememberMe ? env.jwtRememberExpiresIn : env.jwtExpiresIn,
      issuer: 'jnv-missions',
    }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    issuer: 'jnv-missions',
  });
}

export function getAuthCookieOptions(rememberMe = true) {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: rememberMe ? MAX_COOKIE_MS : THIRTY_DAYS_MS,
  };
}

export function getClearCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
  };
}

export function generateResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  return { rawToken, tokenHash, expiresAt };
}

export function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}
