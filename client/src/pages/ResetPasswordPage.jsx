import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import { apiRequest } from '../lib/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = (searchParams.get('token') || '').trim();
  const tokenLooksValid = /^[a-f0-9]{64}$/i.test(token);

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const nextErrors = {};
    if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    } else if (form.password.length > 72) {
      nextErrors.password = 'Password cannot exceed 72 characters.';
    }
    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: {
          token,
          password: form.password,
          confirmPassword: form.confirmPassword,
        },
      });
      navigate('/login', {
        replace: true,
        state: {
          message:
            data?.message ||
            'Password updated successfully. Please sign in with your new password.',
        },
      });
    } catch (err) {
      setError(err.message || 'This reset link is invalid or has expired.');
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  if (!tokenLooksValid) {
    return (
      <AuthLayout variant="reset">
        <div className="text-center">
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center"
            style={{
              backgroundColor: 'var(--yt-red-soft)',
              color: 'var(--yt-red)',
            }}
          >
            <KeyRound className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--fg)' }}>
            Invalid or missing reset link
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
            This password reset link is incomplete or expired. Please request a fresh reset email.
          </p>
          <div className="mt-6 space-y-3">
            <Link
              to="/forgot-password"
              className="w-full h-11 rounded-xl text-sm font-bold ed-btn-primary inline-flex items-center justify-center gap-2"
            >
              <span>Request New Reset Link</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="w-full h-11 rounded-xl text-sm font-semibold ed-btn-secondary inline-flex items-center justify-center"
            >
              Back to Sign In
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout variant="reset">
      <div>
        <div className="mb-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--fg)' }}>
            Set a new password
          </h2>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--fg-muted)' }}>
            Create a strong password you haven&apos;t used before.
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
            <label htmlFor="reset-password" className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--fg-muted)' }} />
              <input
                id="reset-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min 6 characters"
                className="w-full h-11 pl-10 pr-11 rounded-xl text-sm focus:outline-none"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--fg)',
                  border: `1px solid ${fieldErrors.password ? 'var(--yt-red)' : 'var(--border-strong)'}`,
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                style={{ color: 'var(--fg-muted)' }}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium" style={{ color: 'var(--yt-red)' }}>{fieldErrors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="reset-confirm" className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--fg-muted)' }} />
              <input
                id="reset-confirm"
                name="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter your new password"
                className="w-full h-11 pl-10 pr-11 rounded-xl text-sm focus:outline-none"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--fg)',
                  border: `1px solid ${fieldErrors.confirmPassword ? 'var(--yt-red)' : 'var(--border-strong)'}`,
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                style={{ color: 'var(--fg-muted)' }}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium" style={{ color: 'var(--yt-red)' }}>{fieldErrors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl text-sm font-bold ed-btn-primary inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Updating password...</span>
              </>
            ) : (
              <>
                <span>Reset Password</span>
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
    </AuthLayout>
  );
}
