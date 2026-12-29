import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sun,
  Moon,
  PlayCircle,
  UserPlus,
  TrendingUp,
  MapPin,
  GraduationCap,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { INSTITUTE } from '../../data/landingData';

function PanelVisual({ variant }) {
  if (variant === 'signup') {
    const steps = [
      {
        icon: UserPlus,
        title: 'Create your free student account',
        desc: 'Register in 30 seconds for Class 6 JNVST or Sainik School.',
      },
      {
        icon: PlayCircle,
        title: 'Watch organized video classes',
        desc: 'Hindi-medium lessons across Maths, MAT, EVS & Language.',
      },
      {
        icon: TrendingUp,
        title: 'Track watched & remaining lectures',
        desc: 'See completion percentage update on your dashboard.',
      },
    ];
    return (
      <div className="space-y-2.5">
        {steps.map((step, i) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="flex items-start gap-3 rounded-xl p-3"
              style={{
                backgroundColor: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.14)',
              }}
            >
              <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-amber-400/20 text-amber-300">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-amber-300/90">Step 0{i + 1}</div>
                <div className="text-xs font-bold text-white leading-snug">{step.title}</div>
                <div className="text-[11px] text-indigo-100/75 leading-snug">{step.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Consistent Class 6 Student Snapshot across Login, Forgot & Reset pages
  return (
    <div
      className="rounded-2xl p-4 backdrop-blur-md"
      style={{
        backgroundColor: 'rgba(255,255,255,0.09)',
        border: '1px solid rgba(255,255,255,0.16)',
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[11px] text-indigo-200/80 font-medium">Student Progress Snapshot</div>
          <div className="text-sm font-bold text-white mt-0.5">Class 6 · JNVST 2027</div>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300">
          Live
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3">
        {[
          { label: 'Total', value: '14' },
          { label: 'Watched', value: '8' },
          { label: 'Remaining', value: '6' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl p-2.5 text-center"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.35)' }}
          >
            <div className="text-base font-extrabold text-white leading-none">{kpi.value}</div>
            <div className="text-[10px] text-indigo-200/80 mt-1">{kpi.label}</div>
          </div>
        ))}
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-[11px] text-indigo-100/80 mb-1">
          <span>Overall Completion</span>
          <span className="font-bold text-amber-300">57%</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden bg-white/15">
          <div
            className="h-full rounded-full"
            style={{
              width: '57%',
              background: 'linear-gradient(90deg, #fbbf24 0%, #34d399 100%)',
            }}
          />
        </div>
      </div>

      <div
        className="flex items-center justify-between gap-3 rounded-xl px-3 py-2"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.42)' }}
      >
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate">
            Number System (संख्या पद्धति)
          </div>
          <div className="text-[10px] text-indigo-200/75">Maths · 33:00 · Continue watching</div>
        </div>
        <PlayCircle className="w-4 h-4 text-amber-300 shrink-0" />
      </div>
    </div>
  );
}

const PANEL_COPY = {
  login: {
    badge: 'Welcome Back',
    title: 'Continue your Navodaya preparation seamlessly.',
    subtitle: 'Access your Class 6 lectures, remaining queue, and progress dashboard.',
  },
  signup: {
    badge: 'Student Registration',
    title: 'Start your Class 6 JNV Mission today.',
    subtitle: 'Organized video lectures, practice MCQs, and clear daily progress in one place.',
  },
  forgot: {
    badge: 'Account Help',
    title: 'Get back to your Class 6 classes quickly.',
    subtitle: 'Enter your registered email and we will send you a link to reset your password.',
  },
  reset: {
    badge: 'New Password',
    title: 'Choose a new password for your account.',
    subtitle: 'Update your password and get right back to your JNVST & Sainik School classes.',
  },
};

export default function AuthLayout({ variant = 'login', children }) {
  const { theme, toggleTheme } = useTheme();
  const [logoError, setLogoError] = useState(false);
  const copy = PANEL_COPY[variant] || PANEL_COPY.login;

  return (
    <div
      className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)' }}
    >
      {/* Left Brand Panel (Desktop) */}
      <aside
        className="hidden lg:flex lg:col-span-5 relative overflow-hidden flex-col justify-between p-7 xl:p-9 h-full"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 80% 15%, rgba(99, 102, 241, 0.45) 0%, transparent 65%), radial-gradient(ellipse 65% 55% at 15% 88%, rgba(245, 158, 11, 0.22) 0%, transparent 65%), linear-gradient(155deg, #1e1b4b 0%, #2e2a72 52%, #11172a 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute -right-24 -top-24 w-64 h-64 rounded-full border border-dashed"
          style={{ borderColor: 'rgba(255,255,255,0.14)' }}
        />
        <div
          className="pointer-events-none absolute -left-20 -bottom-20 w-56 h-56 rounded-full border border-dashed"
          style={{ borderColor: 'rgba(251,191,36,0.18)' }}
        />

        {/* Brand Header */}
        <Link to="/" className="relative z-10 inline-flex items-center gap-2.5 w-fit">
          {!logoError ? (
            <img
              src={INSTITUTE.logoUrl}
              alt={INSTITUTE.name}
              onError={() => setLogoError(true)}
              className="w-10 h-10 rounded-full object-cover border-2 border-white/70 shadow-md"
            />
          ) : (
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-xs bg-indigo-500 text-amber-300">
              JNV
            </div>
          )}
          <div className="leading-none">
            <div className="font-extrabold text-sm text-white tracking-tight">{INSTITUTE.name}</div>
            <div className="text-[11px] text-amber-300 mt-0.5 font-medium">{INSTITUTE.handle}</div>
          </div>
        </Link>

        {/* Center Headline & Visual */}
        <div className="relative z-10 space-y-5 my-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/12 text-amber-300 border border-white/15 mb-3">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{copy.badge}</span>
            </span>
            <h1 className="text-2xl xl:text-[30px] font-extrabold text-white tracking-[-0.025em] leading-[1.15] text-balance">
              {copy.title}
            </h1>
            <p className="mt-2 text-xs xl:text-sm text-indigo-100/80 leading-relaxed max-w-md">
              {copy.subtitle}
            </p>
            <p className="mt-2 text-xs font-semibold text-amber-300">{INSTITUTE.hindiMotto}</p>
          </div>

          <PanelVisual variant={variant} />
        </div>

        {/* Footer Info */}
        <div className="relative z-10 flex items-center justify-between text-[11px] text-indigo-200/75">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-amber-300" />
            <span>{INSTITUTE.location}</span>
          </span>
          <span className="font-semibold text-amber-300">{INSTITUTE.tagline}</span>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="lg:col-span-7 flex flex-col min-h-[100dvh] lg:min-h-0 lg:h-[100dvh] lg:overflow-y-auto">
        {/* Compact Mobile Top Header (single bar with Back + Logo + Theme) */}
        <div
          className="lg:hidden px-4 py-2.5 flex items-center justify-between shrink-0"
          style={{
            background: 'linear-gradient(125deg, #1e1b4b 0%, #3730a3 100%)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/"
              aria-label="Back to home"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/12 text-white border border-white/20 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Link to="/" className="inline-flex items-center gap-2 min-w-0">
              {!logoError ? (
                <img
                  src={INSTITUTE.logoUrl}
                  alt={INSTITUTE.name}
                  onError={() => setLogoError(true)}
                  className="w-8 h-8 rounded-full object-cover border border-white/70 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-[10px] bg-indigo-500 text-amber-300 shrink-0">
                  JNV
                </div>
              )}
              <div className="leading-none truncate">
                <div className="font-extrabold text-xs text-white truncate">{INSTITUTE.name}</div>
                <div className="text-[10px] text-amber-300 mt-0.5">{INSTITUTE.handle}</div>
              </div>
            </Link>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer bg-white/12 text-white border border-white/20 shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Desktop Top Row */}
        <div className="hidden lg:flex px-7 pt-4 items-center justify-between shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-75"
            style={{ color: 'var(--fg-secondary)' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors"
            style={{
              color: theme === 'dark' ? 'var(--accent-amber)' : 'var(--fg-secondary)',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--surface-subtle)',
            }}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Centered Compact Form Container */}
        <div className="flex-1 flex items-center justify-center px-5 sm:px-8 py-4 lg:py-2">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>

        {/* Compact Brand Footer */}
        <div
          className="px-4 pb-3 pt-1 text-center text-[10px] sm:text-[11px] shrink-0"
          style={{ color: 'var(--fg-muted)' }}
        >
          <span>{INSTITUTE.name} · Class 6 Navodaya &amp; Sainik School Prep</span>
        </div>
      </main>
    </div>
  );
}
