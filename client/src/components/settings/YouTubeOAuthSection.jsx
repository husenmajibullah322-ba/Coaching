import { useState, useEffect, useCallback } from 'react';
import { Youtube, Link2, Unlink, Loader2, ExternalLink } from 'lucide-react';
import { apiRequest } from '../../lib/api';

function SwitchRow({ label, description, checked, onChange, disabled, isLast = false }) {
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

function ChannelRow({ title, subtitle, channel, connectLabel, busy, disabled, onConnect, onDisconnect }) {
  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5"
      style={{ borderBottom: '1px solid var(--border)' }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {channel?.connected && channel.channelThumbnail ? (
          <img
            src={channel.channelThumbnail}
            alt={channel.channelTitle || 'YouTube'}
            className="w-10 h-10 rounded-full object-cover shrink-0"
            style={{ border: '1px solid var(--border)' }}
          />
        ) : (
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{
              backgroundColor: channel?.connected ? 'var(--yt-red-soft)' : 'var(--surface-muted)',
              color: channel?.connected ? 'var(--yt-red)' : 'var(--fg-muted)',
            }}
          >
            <Youtube className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate" style={{ color: 'var(--fg)' }}>
            {channel?.connected ? channel.channelTitle || title : title}
          </div>
          <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--fg-muted)' }}>
            {channel?.connected ? (
              <span className="inline-flex items-center gap-1">
                <span>Connected to YouTube</span>
                {channel.channelId && (
                  <a
                    href={`https://www.youtube.com/channel/${channel.channelId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 hover:underline"
                    style={{ color: 'var(--primary)' }}
                  >
                    <span>View</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </span>
            ) : (
              subtitle
            )}
          </div>
        </div>
      </div>

      {channel?.connected ? (
        <button
          type="button"
          disabled={busy}
          onClick={onDisconnect}
          className="px-3.5 py-2 rounded-lg text-xs font-bold ed-btn-secondary inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Unlink className="w-3.5 h-3.5" />}
          <span>Disconnect</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={busy || disabled}
          onClick={onConnect}
          className="px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--yt-red)',
            color: '#ffffff',
          }}
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
          <span>{connectLabel}</span>
        </button>
      )}
    </div>
  );
}

export default function YouTubeOAuthSection({ role, onNotice }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');

  const isAdmin = role === 'admin';
  const isTeacher = role === 'teacher';

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/youtube/status');
      setStatus(res);
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin && !isTeacher) {
      setLoading(false);
      return;
    }
    loadStatus();
  }, [isAdmin, isTeacher, loadStatus]);

  // Show feedback notice after Google OAuth redirect back to /settings
  useEffect(() => {
    if (!isAdmin && !isTeacher) return;
    const params = new URLSearchParams(window.location.search);
    const ytState = params.get('youtube');
    if (!ytState) return;

    if (ytState === 'connected') {
      const mode = params.get('mode');
      onNotice?.(
        'success',
        mode === 'institute'
          ? 'Institute YouTube channel connected!'
          : 'Your YouTube channel is now connected!'
      );
      loadStatus();
    } else if (ytState === 'error') {
      onNotice?.('error', params.get('reason') || 'Could not connect YouTube channel.');
    }

    params.delete('youtube');
    params.delete('mode');
    params.delete('reason');
    const cleanSearch = params.toString();
    const nextUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`;
    window.history.replaceState({}, '', nextUrl);
  }, [isAdmin, isTeacher, loadStatus, onNotice]);

  if (!isAdmin && !isTeacher) return null;
  if (loading) {
    return (
      <section className="py-6" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--fg-muted)' }}>
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Loading YouTube settings...</span>
        </div>
      </section>
    );
  }
  if (!status) return null;

  // Hide completely from teachers when Admin has turned teacher OAuth OFF
  if (isTeacher && !status.allowTeacherYouTubeOAuth) {
    return null;
  }

  const handleConnect = async (mode) => {
    setBusyKey(`connect-${mode}`);
    try {
      const res = await apiRequest(`/youtube/oauth/start?mode=${mode}`);
      if (res?.url) {
        window.location.href = res.url;
        return;
      }
      onNotice?.('error', 'Could not start Google sign-in.');
    } catch (err) {
      onNotice?.('error', err.message || 'Could not start YouTube connection.');
    } finally {
      setBusyKey('');
    }
  };

  const handleDisconnect = async (mode) => {
    setBusyKey(`disconnect-${mode}`);
    try {
      const res = await apiRequest(`/youtube/disconnect?mode=${mode}`, { method: 'DELETE' });
      onNotice?.('success', res?.message || 'YouTube channel disconnected.');
      await loadStatus();
    } catch (err) {
      onNotice?.('error', err.message || 'Could not disconnect YouTube channel.');
    } finally {
      setBusyKey('');
    }
  };

  const handleToggle = async (field, value) => {
    const prev = status;
    setStatus((s) => ({ ...s, [field]: value }));
    setBusyKey(`toggle-${field}`);
    try {
      await apiRequest('/youtube/settings', {
        method: 'PATCH',
        body: { [field]: value },
      });
      onNotice?.('success', 'YouTube setting updated.');
    } catch (err) {
      setStatus(prev);
      onNotice?.('error', err.message || 'Could not update setting.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <section className="py-6" style={{ borderBottom: '1px solid var(--border)' }}>
      <div className="flex items-center gap-2 mb-1">
        <Youtube className="w-4 h-4" style={{ color: 'var(--yt-red)' }} />
        <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
          {isAdmin ? 'YouTube Channels' : 'My YouTube Channel'}
        </h2>
      </div>
      <p className="text-xs mb-3" style={{ color: 'var(--fg-muted)' }}>
        {isAdmin
          ? 'Connect your institute channel for automatic Unlisted live broadcasts and replays, and control whether teachers can connect their own channels.'
          : status.fallbackToInstituteChannel
          ? 'Connect your own YouTube channel for your live classes. If not connected, classes use the institute channel.'
          : 'Connect your own YouTube channel to save live classes as Unlisted replays.'}
      </p>

      {isAdmin ? (
        <div>
          <ChannelRow
            title="Institute YouTube Channel"
            subtitle={
              status.oauthConfigured
                ? 'Connect @JNVMISSIONS to auto-create Unlisted live streams & replays.'
                : 'YouTube linking is currently unavailable.'
            }
            channel={status.instituteChannel}
            connectLabel="Connect Channel"
            busy={busyKey === 'connect-institute' || busyKey === 'disconnect-institute'}
            disabled={!status.oauthConfigured}
            onConnect={() => handleConnect('institute')}
            onDisconnect={() => handleDisconnect('institute')}
          />

          <SwitchRow
            label="Allow teachers to connect their own YouTube channel"
            description="When turned ON, teachers see a Connect My YouTube button in their Settings."
            checked={Boolean(status.allowTeacherYouTubeOAuth)}
            disabled={busyKey === 'toggle-allowTeacherYouTubeOAuth'}
            isLast={!status.allowTeacherYouTubeOAuth}
            onChange={(val) => handleToggle('allowTeacherYouTubeOAuth', val)}
          />

          {status.allowTeacherYouTubeOAuth && (
            <SwitchRow
              label="Fallback to Institute channel"
              description="If a teacher has not connected their own channel yet, use the Institute channel automatically."
              checked={Boolean(status.fallbackToInstituteChannel)}
              disabled={busyKey === 'toggle-fallbackToInstituteChannel'}
              isLast
              onChange={(val) => handleToggle('fallbackToInstituteChannel', val)}
            />
          )}
        </div>
      ) : (
        <ChannelRow
          title="No personal channel connected"
          subtitle={
            status.oauthConfigured
              ? 'Sign in with Google to connect your YouTube channel for live replays.'
              : 'YouTube linking is currently unavailable.'
          }
          channel={status.myChannel}
          connectLabel="Connect My YouTube"
          busy={busyKey === 'connect-teacher' || busyKey === 'disconnect-teacher'}
          disabled={!status.oauthConfigured}
          onConnect={() => handleConnect('teacher')}
          onDisconnect={() => handleDisconnect('teacher')}
        />
      )}
    </section>
  );
}
