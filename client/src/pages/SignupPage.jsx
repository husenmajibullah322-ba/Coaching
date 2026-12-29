import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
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
    if (form.name.trim().length < 2) nextErrors.name = 'Enter your full name.';
    if (!form.email.trim()) nextErrors.email = 'Enter a valid email.';
    if (form.password.length < 6) {
      nextErrors.password = 'Min 6 characters.';
    } else if (form.password.length > 72) {
      nextErrors.password = 'Max 72 characters.';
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create your account. Please try again.');
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout variant="signup">
      <div>
        <div className="mb-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight" style={{ color: 'var(--fg)' }}>
              Create your account
            </h2>
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
              style={{
                backgroundColor: 'var(--primary-soft)',
                color: 'var(--primary)',
              }}
            >
              Students Only
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
            Create your free student account to start learning.
          </p>
        </div>

        {error && (
          <div
            className="mb-3 rounded-xl px-3.5 py-2 text-xs font-medium flex items-start gap-2"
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

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          {/* Full Name */}
          <div>
            <label htmlFor="signup-name" className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--fg)' }}>
              Full Name
            </label>
            <div className="relative">
              <User className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--fg-muted)' }} />
              <input
                id="signup-name"
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Aarav Kumar"
                className="w-full h-10 pl-9 pr-3 rounded-xl text-sm focus:outline-none"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--fg)',
                  border: `1px solid ${fieldErrors.name ? 'var(--yt-red)' : 'var(--border-strong)'}`,
                }}
              />
            </div>
            {fieldErrors.name && (
              <p className="mt-0.5 text-[11px] font-medium" style={{ color: 'var(--yt-red)' }}>{fieldErrors.name}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="signup-email" className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--fg)' }}>
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--fg-muted)' }} />
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full h-10 pl-9 pr-3 rounded-xl text-sm focus:outline-none"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--fg)',
                  border: `1px solid ${fieldErrors.email ? 'var(--yt-red)' : 'var(--border-strong)'}`,
                }}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-0.5 text-[11px] font-medium" style={{ color: 'var(--yt-red)' }}>{fieldErrors.email}</p>
            )}
          </div>

          {/* Password & Confirm side-by-side on sm+ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="signup-password" className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                Password
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--fg-muted)' }} />
                <input
                  id="signup-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Min 6 characters"
                  className="w-full h-10 pl-9 pr-9 rounded-xl text-sm focus:outline-none"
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
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-0.5 text-[10px] font-medium" style={{ color: 'var(--yt-red)' }}>{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="signup-confirm" className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--fg-muted)' }} />
                <input
                  id="signup-confirm"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className="w-full h-10 pl-9 pr-9 rounded-xl text-sm focus:outline-none"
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
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {showConfirm ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-0.5 text-[10px] font-medium" style={{ color: 'var(--yt-red)' }}>{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-xl text-sm font-bold ed-btn-primary inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed !mt-3.5"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Create Student Account</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div
          className="mt-4 pt-3 text-center space-y-1 text-xs"
          style={{ borderTop: '1px solid var(--border)', color: 'var(--fg-muted)' }}
        >
          <p>
            Already have an account?{' '}
            <Link to="/login" className="font-bold hover:underline" style={{ color: 'var(--primary)' }}>
              Sign In
            </Link>
          </p>
          <p className="text-[10px]">Teachers sign in with Admin-provided credentials.</p>
        </div>
      </div>
    </AuthLayout>
  );
}
