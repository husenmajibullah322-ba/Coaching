import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

function isSmtpConfigured() {
  return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
}

function createTransport() {
  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });
}

function buildResetEmailHtml({ name, resetUrl }) {
  return `
  <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#f8fafc; padding:32px 16px;">
    <div style="max-width:520px; margin:0 auto; background:#ffffff; border:1px solid #e5e7eb; border-radius:16px; overflow:hidden;">
      <div style="background:linear-gradient(135deg,#312e81 0%,#4f46e5 100%); padding:24px 28px; color:#ffffff;">
        <div style="font-size:18px; font-weight:800; letter-spacing:-0.02em;">JNV MISSIONS</div>
        <div style="font-size:12px; color:#fcd34d; margin-top:4px;">लक्ष्य | अध्ययन | सफलता</div>
      </div>
      <div style="padding:28px; color:#111827;">
        <h2 style="margin:0 0 12px; font-size:20px; font-weight:700;">Reset your password</h2>
        <p style="margin:0 0 16px; font-size:14px; line-height:1.6; color:#374151;">
          Hi ${name}, we received a request to reset your JNV MISSIONS account password. Click the button below to choose a new password.
        </p>
        <div style="margin:24px 0;">
          <a href="${resetUrl}" style="display:inline-block; background:#4f46e5; color:#ffffff; text-decoration:none; font-weight:700; font-size:14px; padding:12px 24px; border-radius:10px;">
            Reset Password
          </a>
        </div>
        <p style="margin:0 0 8px; font-size:12px; line-height:1.6; color:#6b7280;">
          This link expires in <strong>15 minutes</strong> and can only be used once.
        </p>
        <p style="margin:0; font-size:12px; line-height:1.6; color:#6b7280;">
          If you didn't request this, you can safely ignore this email — your password won't change.
        </p>
      </div>
    </div>
  </div>`;
}

export async function sendPasswordResetEmail({ to, name, rawToken }) {
  const baseUrl = env.clientUrl.split(',')[0].trim().replace(/\/+$/, '');
  const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

  if (!isSmtpConfigured()) {
    if (!env.isProd) {
      // Development-only convenience: print ONLY to server terminal, never in HTTP response!
      console.log('\n=================================================');
      console.log('[JNV MISSIONS DEV] Password Reset Link (SMTP unset)');
      console.log(`To: ${to}`);
      console.log(`URL: ${resetUrl}`);
      console.log('=================================================\n');
      return { delivered: false, mode: 'dev-console' };
    }
    console.error('[Email] SMTP credentials are missing in production; reset email not sent.');
    return { delivered: false, mode: 'unconfigured' };
  }

  const transporter = createTransport();
  await transporter.sendMail({
    from: env.emailFrom,
    to,
    subject: 'Reset your JNV MISSIONS password',
    text: `Hi ${name},\n\nReset your JNV MISSIONS password using this link (expires in 15 minutes):\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: buildResetEmailHtml({ name, resetUrl }),
  });

  return { delivered: true, mode: 'smtp' };
}
