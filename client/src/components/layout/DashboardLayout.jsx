import { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  PlaySquare,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Sun,
  Moon,
  CheckCheck,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { INSTITUTE } from '../../data/landingData';
import { getInitials } from '../../lib/constants';
import { apiRequest } from '../../lib/api';

function SidebarBrand({ onNavigate }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <Link to="/dashboard" onClick={onNavigate} className="inline-flex items-center gap-2.5">
      {!imgErr ? (
        <img
          src={INSTITUTE.logoUrl}
          alt={INSTITUTE.name}
          onError={() => setImgErr(true)}
          className="w-9 h-9 rounded-full object-cover border shrink-0"
          style={{ borderColor: 'var(--primary-border)' }}
        />
      ) : (
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-[10px] shrink-0"
          style={{
            background: 'linear-gradient(135deg, #4f46e5 0%, #1e1b4b 100%)',
            color: '#fbbf24',
          }}
        >
          JNV
        </div>
      )}
      <div className="leading-none">
        <div className="font-extrabold text-sm tracking-tight" style={{ color: 'var(--fg)' }}>
          {INSTITUTE.name}
        </div>
        <div className="text-[10px] mt-0.5 font-semibold" style={{ color: 'var(--primary)' }}>
          {INSTITUTE.handle}
        </div>
      </div>
    </Link>
  );
}

export default function DashboardLayout({ title = 'Dashboard', subtitle = '', actions = null, children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const notifRef = useRef(null);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/batches', label: 'Batches', icon: Layers },
    { to: '/lectures', label: 'Lectures', icon: PlaySquare },
    ...(user?.role === 'admin'
      ? [{ to: '/teachers', label: 'Teachers', icon: Users }]
      : []),
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  // Lightweight initial unread count fetch (page 1, limit 5)
  useEffect(() => {
    let active = true;
    apiRequest('/notifications?page=1&limit=5')
      .then((res) => {
        if (!active) return;
        setUnreadCount(res?.unreadCount || 0);
        setNotifications(res?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const toggleNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      setNotifLoading(true);
      try {
        const res = await apiRequest('/notifications?page=1&limit=6');
        setNotifications(res?.items || []);
        setUnreadCount(res?.unreadCount || 0);
      } catch {
        // Keep previous state silently
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Ignore
    }
  };

  const handleNotifClick = async (notif) => {
    setNotifOpen(false);
    if (!notif.read) {
      apiRequest(`/notifications/${notif.id}/read`, { method: 'PATCH' }).catch(() => {});
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
    }
    if (notif.link) navigate(notif.link);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const roleBadgeColor =
    user?.role === 'admin'
      ? { bg: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }
      : user?.role === 'teacher'
      ? { bg: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' }
      : { bg: 'var(--primary-soft)', color: 'var(--primary)' };

  const renderNavLinks = (onNavigate) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={({ isActive }) => ({
              backgroundColor: isActive ? 'var(--primary-soft)' : 'transparent',
              color: isActive ? 'var(--link-accent)' : 'var(--fg-secondary)',
            })}
          >
            <Icon className="w-4.5 h-4.5 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div
      className="min-h-screen flex"
      style={{ backgroundColor: 'var(--surface-subtle)', color: 'var(--fg)' }}
    >
      {/* Fixed Desktop Sidebar */}
      <aside
        className="hidden lg:flex fixed inset-y-0 left-0 w-[250px] flex-col p-4 z-30"
        style={{
          backgroundColor: 'var(--surface)',
          borderRight: '1px solid var(--border)',
        }}
      >
        <div className="px-1 pt-1 pb-6">
          <SidebarBrand />
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

        {/* Bottom User Summary */}
        <div className="pt-4 mt-4 space-y-2.5" style={{ borderTop: '1px solid var(--border)' }}>
          <Link
            to="/settings"
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors"
            style={{ backgroundColor: 'var(--surface-subtle)' }}
          >
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0"
              style={{
                background: 'linear-gradient(135deg, #4f46e5 0%, #312e81 100%)',
                color: '#ffffff',
              }}
            >
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold truncate" style={{ color: 'var(--fg)' }}>
                {user?.name}
              </div>
              <span
                className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold uppercase tracking-wide"
                style={{ backgroundColor: roleBadgeColor.bg, color: roleBadgeColor.color }}
              >
                {user?.role}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ed-btn-secondary"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0"
            style={{ backgroundColor: 'rgba(15,23,42,0.55)' }}
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="absolute inset-y-0 left-0 w-[275px] max-w-[85vw] flex flex-col p-4"
            style={{
              backgroundColor: 'var(--surface)',
              borderRight: '1px solid var(--border)',
            }}
          >
            <div
              className="flex items-center justify-between pb-4 mb-4"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <SidebarBrand onNavigate={() => setMobileOpen(false)} />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                style={{ border: '1px solid var(--border)', color: 'var(--fg)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setMobileOpen(false))}
            </div>

            <div className="pt-4 mt-4 space-y-2.5" style={{ borderTop: '1px solid var(--border)' }}>
              <div
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl"
                style={{ backgroundColor: 'var(--surface-subtle)' }}
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, #4f46e5 0%, #312e81 100%)',
                    color: '#ffffff',
                  }}
                >
                  {getInitials(user?.name)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate" style={{ color: 'var(--fg)' }}>
                    {user?.name}
                  </div>
                  <span
                    className="inline-block mt-0.5 px-1.5 rounded text-[10px] font-bold uppercase"
                    style={{ backgroundColor: roleBadgeColor.bg, color: roleBadgeColor.color }}
                  >
                    {user?.role}
                  </span>
                </div>
              </div>

              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold ed-btn-secondary"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Landing Page</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ed-btn-primary"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[250px] flex flex-col min-w-0">
        {/* Sticky Topbar */}
        <header
          className="sticky top-0 z-20 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 backdrop-blur-md"
          style={{
            backgroundColor: theme === 'dark' ? 'rgba(11,16,32,0.88)' : 'rgba(255,255,255,0.88)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
              style={{
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--fg)',
              }}
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight truncate" style={{ color: 'var(--fg)' }}>
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block text-xs truncate" style={{ color: 'var(--fg-muted)' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {actions}

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={toggleNotifications}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                style={{
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--fg-secondary)',
                }}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center"
                    style={{ backgroundColor: 'var(--yt-red)', color: '#ffffff' }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className="absolute right-0 mt-2 w-[310px] sm:w-[340px] rounded-2xl overflow-hidden ed-elevated z-40"
                  style={{ backgroundColor: 'var(--surface)' }}
                >
                  <div
                    className="px-4 py-3 flex items-center justify-between"
                    style={{ borderBottom: '1px solid var(--border)' }}
                  >
                    <span className="text-sm font-bold" style={{ color: 'var(--fg)' }}>
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                        style={{ color: 'var(--primary)' }}
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-[300px] overflow-y-auto">
                    {notifLoading ? (
                      <div className="p-5 text-center text-xs" style={{ color: 'var(--fg-muted)' }}>
                        Loading alerts...
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs" style={{ color: 'var(--fg-muted)' }}>
                        You&apos;re all caught up! No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n, idx) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotifClick(n)}
                          className="w-full px-4 py-3 text-left cursor-pointer transition-colors"
                          style={{
                            backgroundColor: n.read ? 'transparent' : 'var(--primary-soft)',
                            borderBottom:
                              idx < notifications.length - 1 ? '1px solid var(--border)' : 'none',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold" style={{ color: 'var(--fg)' }}>
                              {n.title}
                            </span>
                            {!n.read && (
                              <span
                                className="w-2 h-2 rounded-full shrink-0 mt-1"
                                style={{ backgroundColor: 'var(--primary)' }}
                              />
                            )}
                          </div>
                          <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--fg-secondary)' }}>
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
              style={{
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
                color: theme === 'dark' ? 'var(--accent-amber)' : 'var(--fg-secondary)',
              }}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1380px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
