import { useState, useEffect, useCallback } from 'react';
import {
  User,
  Bell,
  Lock,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import YouTubeOAuthSection from '../components/settings/YouTubeOAuthSection';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiRequest } from '../lib/api';
import { isWebPushConfigured, enableWebPush, disableWebPush } from '../lib/firebase';

function ToggleRow({ label, description, checked, onChange, disabled, isLast = false }) {
  return (
    <div
      className="flex items-center justify-between gap-4 py-3.5"
      style={isLast ? undefined : { borderBottom: '1px solid var(--border)' }}
    >
      <div>
        <div className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>
          {label}
        </div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--fg-muted)' }}>
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        disabled={disabled}
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="w-11 h-6 rounded-full p-0.5 flex items-center cursor-pointer transition-colors shrink-0 disabled:opacity-50"
        style={{
          backgroundColor: checked ? 'var(--primary)' : 'var(--surface-strong)',
          justifyContent: checked ? 'flex-end' : 'flex-start',
        }}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const [profile, setProfile] = useState({ name: '', subjectSpecialty: '' });
  const [prefs, setPrefs] = useState({
    newLectures: true,
    announcements: true,
    emailUpdates: false,
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(() => {
    try {
      return Boolean(localStorage.getItem('jnv-fcm-token'));
    } catch {
      return false;
    }
  });
  const [notice, setNotice] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || '',
      subjectSpecialty: user.subjectSpecialty || '',
    });
    setPrefs({
      newLectures: user.notificationPrefs?.newLectures ?? true,
      announcements: user.notificationPrefs?.announcements ?? true,
      emailUpdates: user.notificationPrefs?.emailUpdates ?? false,
    });
  }, [user]);

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice({ type: '', text: '' }), 4000);
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/settings/profile', {
        method: 'PATCH',
        body: {
          name: profile.name.trim(),
          ...(user?.role !== 'student' ? { subjectSpecialty: profile.subjectSpecialty.trim() } : {}),
        },
      });
      await refreshUser();
      showNotice('success', 'Profile saved successfully.');
    } catch (err) {
      showNotice('error', err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTogglePref = async (key, val) => {
    const prev = prefs;
    const next = { ...prefs, [key]: val };
    setPrefs(next);
    setSavingPrefs(true);
    try {
      await apiRequest('/settings/notifications', { method: 'PATCH', body: next });
      await refreshUser();
      showNotice('success', 'Notification preference updated.');
    } catch (err) {
      setPrefs(prev);
      showNotice('error', err.message || 'Could not save preference.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleTogglePush = async () => {
    setPushBusy(true);
    try {
      if (pushEnabled) {
        await disableWebPush();
        setPushEnabled(false);
        showNotice('success', 'Device push alerts disabled.');
      } else {
        await enableWebPush();
        setPushEnabled(true);
        showNotice('success', 'Device push alerts enabled!');
      }
    } catch (err) {
      showNotice('error', err.message || 'Could not update push notifications.');
    } finally {
      setPushBusy(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 6) {
      showNotice('error', 'New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      showNotice('error', 'New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await apiRequest('/settings/password', { method: 'PATCH', body: passwords });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showNotice('success', 'Password changed successfully.');
    } catch (err) {
      showNotice('error', err.message || 'Could not change password.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Manage your profile, notifications, appearance, and password."
    >
      {/* Centered, flat, cardless layout */}
      <div className="w-full max-w-2xl mx-auto">
        {notice.text && (
          <div
            className="mb-6 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2"
            style={{
              backgroundColor:
                notice.type === 'success' ? 'var(--accent-emerald-soft)' : 'var(--yt-red-soft)',
              color: notice.type === 'success' ? 'var(--accent-emerald)' : 'var(--yt-red)',
              border: `1px solid ${notice.type === 'success' ? 'var(--accent-emerald)' : 'var(--yt-red)'}`,
            }}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Profile Section */}
        <section className="py-6" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-1">
            <User className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
              Profile Information
            </h2>
          </div>
          <p className="text-xs mb-5" style={{ color: 'var(--fg-muted)' }}>
            Update your display name and account details.
          </p>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-name" className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>
                  Full Name
                </label>
                <input
                  id="set-name"
                  name="name"
                  type="text"
                  required
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--fg)',
                    border: '1px solid var(--border-strong)',
                  }}
                />
              </div>

              <div>
                <label htmlFor="set-email" className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>
                  Email Address
                </label>
                <input
                  id="set-email"
                  name="email"
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full h-10 px-3.5 rounded-xl text-sm opacity-70 cursor-not-allowed"
                  style={{
                    backgroundColor: 'var(--surface-muted)',
                    color: 'var(--fg-secondary)',
                    border: '1px solid var(--border)',
                  }}
                />
              </div>
            </div>

            {user?.role !== 'student' && (
              <div>
                <label htmlFor="set-subject" className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>
                  Subject Specialty
                </label>
                <input
                  id="set-subject"
                  name="subjectSpecialty"
                  type="text"
                  value={profile.subjectSpecialty}
                  onChange={(e) => setProfile((p) => ({ ...p, subjectSpecialty: e.target.value }))}
                  placeholder="e.g. Mathematics & Mental Ability"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--fg)',
                    border: '1px solid var(--border-strong)',
                  }}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Profile</span>
            </button>
          </form>
        </section>

        {/* Notifications Section */}
        <section className="py-6" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-1">
            <Bell className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
              Notifications
            </h2>
          </div>
          <p className="text-xs mb-3" style={{ color: 'var(--fg-muted)' }}>
            Choose which alerts appear for your enrolled batches.
          </p>

          <div>
            <ToggleRow
              label="New Lecture & Live Alerts"
              description="Get notified when a new recorded or live class goes up in your batch."
              checked={prefs.newLectures}
              disabled={savingPrefs}
              onChange={(val) => handleTogglePref('newLectures', val)}
            />
            <ToggleRow
              label="Announcements"
              description="Important exam dates, cutoff updates, and institute notices."
              checked={prefs.announcements}
              disabled={savingPrefs}
              onChange={(val) => handleTogglePref('announcements', val)}
            />
            <ToggleRow
              label="Email Updates"
              description="Receive occasional summary emails about newly uploaded classes."
              checked={prefs.emailUpdates}
              disabled={savingPrefs}
              isLast
              onChange={(val) => handleTogglePref('emailUpdates', val)}
            />
          </div>

          <div
            className="mt-4 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>
                Device Push Alerts
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                {isWebPushConfigured()
                  ? 'Receive instant alerts on this phone or browser even when the app is closed.'
                  : 'Push notifications are currently unavailable on this device.'}
              </div>
            </div>
            <button
              type="button"
              disabled={pushBusy}
              onClick={handleTogglePush}
              className={`px-4 py-2 rounded-lg text-xs font-bold shrink-0 cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                pushEnabled ? 'ed-btn-secondary' : 'ed-btn-primary'
              }`}
            >
              {pushBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{pushEnabled ? 'Disable Push' : 'Enable Push Alerts'}</span>
            </button>
          </div>
        </section>

        {/* YouTube OAuth Integration (Admin always, Teacher only when Admin enables it) */}
        <YouTubeOAuthSection role={user?.role} onNotice={showNotice} />

        {/* Appearance Section */}
        <section className="py-6" style={{ borderBottom: '1px solid var(--border)' }}>
          <h2 className="text-base font-bold mb-1" style={{ color: 'var(--fg)' }}>
            Appearance
          </h2>
          <p className="text-xs mb-4" style={{ color: 'var(--fg-muted)' }}>
            Switch between bright Light mode and deep-navy Dark mode.
          </p>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            {[
              { id: 'light', label: 'Light Mode', icon: Sun },
              { id: 'dark', label: 'Dark Mode', icon: Moon },
            ].map((mode) => {
              const active = theme === mode.id;
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setTheme(mode.id)}
                  className="p-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold cursor-pointer transition-all"
                  style={{
                    backgroundColor: active ? 'var(--primary-soft)' : 'var(--surface)',
                    color: active ? 'var(--primary)' : 'var(--fg-secondary)',
                    border: `1.5px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                  }}
                >
                  <Icon className="w-4 h-4" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Password Section */}
        <section className="py-6">
          <div className="flex items-center gap-2 mb-1">
            <Lock className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
              Change Password
            </h2>
          </div>
          <p className="text-xs mb-5" style={{ color: 'var(--fg-muted)' }}>
            Use at least 6 characters for your new password.
          </p>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label htmlFor="pw-current" className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>
                Current Password
              </label>
              <input
                id="pw-current"
                name="currentPassword"
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--fg)',
                  border: '1px solid var(--border-strong)',
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pw-new" className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>
                  New Password
                </label>
                <input
                  id="pw-new"
                  name="newPassword"
                  type="password"
                  required
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Min 6 characters"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--fg)',
                    border: '1px solid var(--border-strong)',
                  }}
                />
              </div>
              <div>
                <label htmlFor="pw-confirm" className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>
                  Confirm New Password
                </label>
                <input
                  id="pw-confirm"
                  name="confirmPassword"
                  type="password"
                  required
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="Re-enter password"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--fg)',
                    border: '1px solid var(--border-strong)',
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPw}
              className="px-5 py-2.5 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {savingPw && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Update Password</span>
            </button>
          </form>
        </section>
      </div>
    </DashboardLayout>
  );
}
