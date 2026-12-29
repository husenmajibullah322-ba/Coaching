import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import { apiRequest } from '../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const sendRequest = async () => {
    setError('');
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setSent(true);
      setCooldown(60);
    } catch (err) {
      setError(err.message || 'Could not process request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendRequest();
  };

  return (
    <AuthLayout variant="forgot">
      {sent ? (
        <div className="text-center">
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center"
            style={{
              backgroundColor: 'var(--accent-emerald-soft)',
              color: 'var(--accent-emerald)',
            }}
          >
            <MailCheck className="w-8 h-8" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--fg)' }}>
            Check your inbox
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--fg-secondary)' }}>
            If an account exists for <strong style={{ color: 'var(--fg)' }}>{email}</strong>, we
            have sent a secure password reset link. It expires in <strong>15 minutes</strong>.
          </p>

          <div
            className="mt-5 rounded-xl p-4 text-left text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--surface-muted)',
              border: '1px solid var(--border)',
              color: 'var(--fg-secondary)',
            }}
          >
            <div className="font-bold mb-1" style={{ color: 'var(--fg)' }}>
              Didn&apos;t receive the email?
            </div>
            <ul className="list-disc pl-4 space-y-1">
              <li>Check your Spam / Promotions folder.</li>
              <li>Make sure you entered the exact email you registered with.</li>
              <li>Teachers &amp; Admin can also contact the institute administrator if needed.</li>
            </ul>
          </div>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={cooldown > 0 || submitting}
              onClick={sendRequest}
              className="w-full h-11 rounded-xl text-sm font-semibold ed-btn-secondary inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>
                {cooldown > 0 ? `Resend link in ${cooldown}s` : 'Resend reset link'}
              </span>
            </button>

            <Link
              to="/login"
              className="w-full h-11 rounded-xl text-sm font-bold ed-btn-primary inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--fg)' }}>
              Forgot your password?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
              Enter the email linked to your Student, Teacher, or Admin account and we&apos;ll send
              you a secure reset link.
            </p>
          </div>

          {error && (
            <div
              className="mb-5 rounded-xl px-4 py-3 text-xs font-medium flex items-start gap-2.5"
              style={{
                backgroundColor: 'var(--yt-red-soft)',
                border: '1px solid var(--yt-red)',
                color: 'var(--yt-red)',
              }}
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-semibold mb-1.5"
                style={{ color: 'var(--fg)' }}
              >
                Registered Email Address
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--fg-muted)' }}
                />
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@example.com"
                  className="w-full h-11 pl-10 pr-4 rounded-xl text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--fg)',
                    border: `1px solid ${error ? 'var(--yt-red)' : 'var(--border-strong)'}`,
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl text-sm font-bold ed-btn-primary inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending reset link...</span>
                </>
              ) : (
                <>
                  <span>Send Reset Link</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div
            className="mt-7 pt-5 text-center text-sm"
            style={{ borderTop: '1px solid var(--border)', color: 'var(--fg-muted)' }}
          >
            Remembered your password?{' '}
            <Link to="/login" className="font-bold hover:underline" style={{ color: 'var(--primary)' }}>
              Back to Sign In
            </Link>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
