import { useState, useEffect, useRef } from 'react';
import { Menu, X, ChevronDown, ArrowRight, Youtube, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { INSTITUTE, NAV_LINKS, COURSE_DROPDOWN_ITEMS } from '../../data/landingData';

export function BrandLogo({ showSub = false }) {
  const [imgError, setImgError] = useState(false);

  return (
    <a href="#home" className="inline-flex items-center gap-2.5 shrink-0">
      {!imgError ? (
        <img
          src={INSTITUTE.logoUrl}
          alt={INSTITUTE.name}
          onError={() => setImgError(true)}
          className="w-10 h-10 rounded-full object-cover shrink-0 border"
          style={{ borderColor: 'var(--primary-border)' }}
        />
      ) : (
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-xs tracking-tight shrink-0"
          style={{
            background: 'linear-gradient(135deg, #4f46e5 0%, #1e1b4b 100%)',
            color: '#fbbf24',
          }}
        >
          JNV
        </div>
      )}
      <div className="flex flex-col leading-none">
        <span className="font-extrabold text-sm tracking-tight" style={{ color: 'var(--fg)' }}>
          {INSTITUTE.name}
        </span>
        {showSub && (
          <span className="text-[11px] mt-0.5 font-medium" style={{ color: 'var(--primary)' }}>
            {INSTITUTE.handle}
          </span>
        )}
      </div>
    </a>
  );
}

export default function Navbar({ onOpenAuth }) {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [coursesOpen, setCoursesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCoursesOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setCoursesOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 w-full transition-all duration-300 ${
          scrolled ? 'backdrop-blur-xl backdrop-saturate-150 shadow-sm' : ''
        }`}
        style={{
          backgroundColor: scrolled
            ? theme === 'dark'
              ? 'rgba(11, 16, 32, 0.56)'
              : 'rgba(255, 255, 255, 0.56)'
            : 'transparent',
          borderBottom: scrolled
            ? theme === 'dark'
              ? '1px solid rgba(148, 163, 184, 0.16)'
              : '1px solid rgba(15, 23, 42, 0.08)'
            : '1px solid transparent',
        }}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
          {/* Left: Logo + All Courses Dropdown + Nav Links */}
          <div className="flex items-center gap-5 lg:gap-7 min-w-0">
            <BrandLogo />

            {/* PW-style Indigo-bordered All Courses Dropdown */}
            <div ref={dropdownRef} className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => setCoursesOpen((v) => !v)}
                aria-expanded={coursesOpen}
                className="px-3.5 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  color: 'var(--primary)',
                  border: '1px solid var(--primary-border)',
                  backgroundColor: coursesOpen ? 'var(--primary-soft)' : 'var(--bg)',
                }}
              >
                <span>All Courses</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    coursesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {coursesOpen && (
                <div
                  className="absolute left-0 mt-2 w-[305px] rounded-xl p-2 ed-elevated z-50"
                  style={{ backgroundColor: 'var(--surface)' }}
                >
                  <div
                    className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--primary)' }}
                  >
                    Class 6 Entrance Prep
                  </div>
                  {COURSE_DROPDOWN_ITEMS.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      onClick={() => setCoursesOpen(false)}
                      className="block px-3 py-2 rounded-lg transition-colors"
                      style={{ color: 'var(--fg)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--primary-soft)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <div className="text-sm font-semibold">{item.label}</div>
                      <div className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                        {item.desc}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>

            <nav className="hidden md:flex items-center gap-5 lg:gap-6">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-sm font-medium transition-colors whitespace-nowrap hover:opacity-100"
                  style={{ color: 'var(--fg-secondary)' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = 'var(--primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'var(--fg-secondary)';
                  }}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          {/* Right: Theme Toggle + Login/Register + Mobile Hamburger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors"
              style={{
                color: theme === 'dark' ? 'var(--accent-amber)' : 'var(--fg-secondary)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface-subtle)',
              }}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer ed-btn-dark whitespace-nowrap"
            >
              Login / Register
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden w-9 h-9 rounded-lg inline-flex items-center justify-center cursor-pointer"
              style={{
                color: 'var(--fg)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
              }}
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0"
            style={{ backgroundColor: 'rgba(15,23,42,0.55)' }}
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="absolute right-0 top-0 bottom-0 w-[300px] max-w-[86vw] flex flex-col p-5"
            style={{
              backgroundColor: 'var(--bg)',
              borderLeft: '1px solid var(--border)',
            }}
          >
            <div
              className="flex items-center justify-between pb-4"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <BrandLogo showSub />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer"
                style={{ border: '1px solid var(--border)', color: 'var(--fg)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex flex-col py-4 gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-semibold"
                  style={{ color: 'var(--fg)' }}
                >
                  {link.label}
                </a>
              ))}
              <a
                href={INSTITUTE.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2"
                style={{ color: 'var(--yt-red)' }}
              >
                <Youtube className="w-4 h-4" />
                <span>{INSTITUTE.handle}</span>
              </a>
            </nav>

            <div
              className="mt-auto pt-4 flex flex-col gap-2.5"
              style={{ borderTop: '1px solid var(--border)' }}
            >
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('signup');
                }}
                className="w-full py-2.5 rounded-lg text-sm font-semibold ed-btn-primary inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Register as Student</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('signin');
                }}
                className="w-full py-2.5 rounded-lg text-sm font-semibold ed-btn-secondary cursor-pointer"
              >
                Login (Student / Faculty)
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
