import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Home, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { INSTITUTE } from '../data/landingData';

export default function DashboardPlaceholderPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-5"
      style={{ backgroundColor: 'var(--surface-subtle)', color: 'var(--fg)' }}
    >
      <div
        className="w-full max-w-lg rounded-2xl p-7 sm:p-8 ed-elevated text-center"
        style={{ backgroundColor: 'var(--surface)' }}
      >
        <div
          className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
          style={{
            backgroundColor: 'var(--primary-soft)',
            color: 'var(--primary)',
          }}
        >
          <Sparkles className="w-7 h-7" />
        </div>

        <span
          className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-3"
          style={{
            backgroundColor: 'var(--accent-amber-soft)',
            color: 'var(--accent-amber)',
          }}
        >
          {user?.role || 'student'} account
        </span>

        <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--fg)' }}>
          Welcome, {user?.name || 'Learner'}!
        </h1>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
          You are securely signed in to <strong>{INSTITUTE.name}</strong> ({user?.email}). Phase 3
          will build the full Dashboard with sidebar, stats, latest &amp; remaining lectures, and
          settings right here.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="px-5 py-2.5 rounded-lg text-sm font-semibold ed-btn-secondary inline-flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Landing Page</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold ed-btn-primary inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
