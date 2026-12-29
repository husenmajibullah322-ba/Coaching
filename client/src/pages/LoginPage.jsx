import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const resetSuccessMessage = location.state?.message || '';
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [loginMode, setLoginMode] = useState('student');
  const [form, setForm] = useState({ email: '', password: '', rememberMe: true });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = 'Please enter your email address.';
    if (!form.password) nextErrors.password = 'Please enter your password.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login({
        email: form.email.trim(),
        password: form.password,
        rememberMe: form.rememberMe,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout variant="login">
      <div>
        <div className="mb-4">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight" style={{ color: 'var(--fg)' }}>
            Sign in to your account
          </h2>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--fg-muted)' }}>
            Enter your email and password to open your portal.
          </p>
        </div>

        {/* Visual Role Mode Tabs */}
        <div
          className="grid grid-cols-2 p-1 rounded-xl mb-4"
          style={{
            backgroundColor: 'var(--surface-muted)',
            border: '1px solid var(--border)',
          }}
        >
          {[
            { id: 'student', label: 'Student', icon: GraduationCap },
            { id: 'staff', label: 'Teacher / Admin', icon: ShieldCheck },
          ].map((tab) => {
            const active = loginMode === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLoginMode(tab.id)}
                className="py-1.5 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                style={{
                  backgroundColor: active ? 'var(--primary-soft)' : 'transparent',
                  color: active ? 'var(--link-accent)' : 'var(--fg-muted)',
                  border: active ? '1px solid var(--primary-border)' : '1px solid transparent',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loginMode === 'staff' && (
          <div
            className="mb-3.5 rounded-xl px-3.5 py-2.5 text-[11px] leading-relaxed flex items-start gap-2"
            style={{
              backgroundColor: 'var(--primary-soft)',
              border: '1px solid var(--primary-border)',
              color: 'var(--fg-secondary)',
            }}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--primary)' }} />
            <span>
              Teacher accounts are created by the institute Admin. Use your assigned email and password.
            </span>
          </div>
        )}

        {resetSuccessMessage && (
          <div
            className="mb-3.5 rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-start gap-2"
            style={{
              backgroundColor: 'var(--accent-emerald-soft)',
              border: '1px solid var(--accent-emerald)',
              color: 'var(--accent-emerald)',
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{resetSuccessMessage}</span>
          </div>
        )}

        {error && (
          <div
            className="mb-3.5 rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-start gap-2"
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
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--fg-muted)' }}
              />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full h-10 pl-10 pr-4 rounded-xl text-sm focus:outline-none transition-all"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--fg)',
                  border: `1px solid ${fieldErrors.email ? 'var(--yt-red)' : 'var(--border-strong)'}`,
                }}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1 text-[11px] font-medium" style={{ color: 'var(--yt-red)' }}>
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="block text-xs font-semibold" style={{ color: 'var(--fg)' }}>
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-semibold hover:underline" style={{ color: 'var(--primary)' }}>
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--fg-muted)' }}
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="w-full h-10 pl-10 pr-10 rounded-xl text-sm focus:outline-none transition-all"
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
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 cursor-pointer"
                style={{ color: 'var(--fg-muted)' }}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-[11px] font-medium" style={{ color: 'var(--yt-red)' }}>
                {fieldErrors.password}
              </p>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none" style={{ color: 'var(--fg-secondary)' }}>
            <input
              type="checkbox"
              name="rememberMe"
              checked={form.rememberMe}
              onChange={handleChange}
              className="w-3.5 h-3.5 rounded accent-indigo-600"
            />
            <span>Keep me signed in</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-xl text-sm font-bold ed-btn-primary inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div
          className="mt-5 pt-4 text-center text-xs sm:text-sm"
          style={{ borderTop: '1px solid var(--border)', color: 'var(--fg-muted)' }}
        >
          New student here?{' '}
          <Link to="/signup" className="font-bold hover:underline" style={{ color: 'var(--primary)' }}>
            Create a free account
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
