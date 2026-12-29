import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env when running locally (Vercel injects env directly)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT) || 5000,
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  serverUrl: (process.env.SERVER_URL || 'http://localhost:5000').replace(/\/+$/, ''),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtCookieName: process.env.JWT_COOKIE_NAME || 'jnv_session',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '400d',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT) || 465,
  smtpSecure: String(process.env.SMTP_SECURE || 'true') === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'JNV MISSIONS <no-reply@jnvmissions.example>',
  adminName: process.env.ADMIN_NAME || 'JNV Missions Admin',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  // LiveKit Cloud (in-app live classes)
  livekitUrl: (process.env.LIVEKIT_URL || '').trim(),
  livekitApiKey: (process.env.LIVEKIT_API_KEY || '').trim(),
  livekitApiSecret: (process.env.LIVEKIT_API_SECRET || '').trim(),
  // Optional YouTube RTMP push target for LiveKit Egress (fallback if OAuth not connected)
  youtubeRtmpUrl: (process.env.YOUTUBE_RTMP_URL || '').trim().replace(/\/+$/, ''),
  youtubeStreamKey: (process.env.YOUTUBE_STREAM_KEY || '').trim(),
  // Google OAuth 2.0 + YouTube Data API v3 (Admin + optional Teacher channels)
  googleOAuthClientId: (process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim(),
  googleOAuthClientSecret: (process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim(),
  googleOAuthRedirectUri: (
    process.env.GOOGLE_OAUTH_REDIRECT_URI ||
    `${(process.env.SERVER_URL || 'http://localhost:5000').replace(/\/+$/, '')}/api/youtube/oauth/callback`
  ).trim(),
  tokenEncryptionKey: (process.env.TOKEN_ENCRYPTION_KEY || '').trim(),
  // Firebase Admin SDK (single-line JSON string for FCM push notifications)
  firebaseServiceAccountJson: (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim(),
};

export function getAllowedOrigins() {
  return env.clientUrl
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function getJwtSecret() {
  if (env.jwtSecret && env.jwtSecret.length >= 24) {
    return env.jwtSecret;
  }
  if (env.isProd) {
    throw new Error('JWT_SECRET environment variable must be set (min 24 chars) in production.');
  }
  // Local dev fallback only so syntax/smoke tests don't crash if .env is missing
  return 'dev-only-insecure-secret-change-in-env-immediately';
}
