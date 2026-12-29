import { useState, useEffect, useCallback } from 'react';
import '@livekit/components-styles';
import {
  LiveKitRoom,
  VideoConference,
  RoomAudioRenderer,
} from '@livekit/components-react';
import { Radio, Youtube, Square, Loader2, AlertCircle, Wifi } from 'lucide-react';
import { apiRequest } from '../../lib/api';

export default function LiveRoom({ lecture, onEnded }) {
  const [tokenData, setTokenData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notConfigured, setNotConfigured] = useState(false);

  const [egressId, setEgressId] = useState(lecture.egressId || '');
  const [egressBusy, setEgressBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const joinRoom = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotConfigured(false);
    try {
      const res = await apiRequest('/livekit/token', {
        method: 'POST',
        body: { lectureId: lecture.id },
      });
      setTokenData(res);
    } catch (err) {
      if (err?.status === 503) {
        setNotConfigured(true);
      }
      setError(err.message || 'Could not connect to live classroom.');
    } finally {
      setLoading(false);
    }
  }, [lecture.id]);

  useEffect(() => {
    joinRoom();
  }, [joinRoom]);

  const handleStartYouTubePush = async () => {
    setEgressBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest('/livekit/egress/start', {
        method: 'POST',
        body: { lectureId: lecture.id },
      });
      setEgressId(res?.egressId || 'active');
      setNotice(res?.message || 'Streaming live to YouTube in background!');
    } catch (err) {
      setError(err.message || 'Could not start YouTube stream.');
    } finally {
      setEgressBusy(false);
    }
  };

  const handleStopYouTubePush = async (endClass = false) => {
    setEgressBusy(true);
    setError('');
    try {
      await apiRequest('/livekit/egress/stop', {
        method: 'POST',
        body: { lectureId: lecture.id, endClass },
      });
      setEgressId('');
      if (endClass) {
        onEnded?.();
      } else {
        setNotice('YouTube background stream stopped.');
      }
    } catch (err) {
      setError(err.message || 'Could not stop stream.');
    } finally {
      setEgressBusy(false);
    }
  };

  if (loading) {
    return (
      <div
        className="aspect-video w-full rounded-2xl flex flex-col items-center justify-center gap-3"
        style={{ backgroundColor: '#0b1020', color: '#ffffff' }}
      >
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        <p className="text-sm font-medium text-indigo-100/85">Joining live classroom...</p>
      </div>
    );
  }

  if (notConfigured || (!tokenData && error)) {
    return (
      <div
        className="rounded-2xl p-8 sm:p-10 text-center space-y-3"
        style={{
          backgroundColor: 'var(--surface)',
          border: '1px dashed var(--border-strong)',
        }}
      >
        <div
          className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
          style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
        >
          <Wifi className="w-6 h-6" />
        </div>
        <h3 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
          {notConfigured ? 'Live classroom is temporarily unavailable' : 'Could not join live class'}
        </h3>
        <p className="text-xs max-w-md mx-auto leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
          {error}
        </p>
        <button
          type="button"
          onClick={joinRoom}
          className="px-4 py-2 rounded-lg text-xs font-bold ed-btn-primary cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const isHost = Boolean(tokenData?.isHost);

  return (
    <div className="space-y-3">
      {/* Teacher Controls Strip */}
      {isHost && (
        <div
          className="rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold animate-pulse">
              <Radio className="w-3 h-3" />
              LIVE ROOM
            </span>
            {egressId && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
              >
                <Youtube className="w-3 h-3" />
                Recording to YouTube
              </span>
            )}
          </div>

          {lecture.canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              {egressId ? (
                <button
                  type="button"
                  disabled={egressBusy}
                  onClick={() => handleStopYouTubePush(false)}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold ed-btn-secondary inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <Youtube className="w-3.5 h-3.5" style={{ color: 'var(--yt-red)' }} />
                  <span>Stop YouTube Push</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={egressBusy || !tokenData?.rtmpConfigured}
                  title={
                    tokenData?.rtmpConfigured
                      ? 'Stream room live to YouTube in background'
                      : 'Connect a YouTube channel in Settings to stream live.'
                  }
                  onClick={handleStartYouTubePush}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
                >
                  <Youtube className="w-3.5 h-3.5" />
                  <span>Stream to YouTube</span>
                </button>
              )}

              <button
                type="button"
                disabled={egressBusy}
                onClick={() => handleStopYouTubePush(true)}
                className="px-3 py-1.5 rounded-lg text-[11px] font-bold ed-btn-dark inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>End Live</span>
              </button>
            </div>
          )}
        </div>
      )}

      {notice && (
        <div
          className="rounded-xl px-3.5 py-2 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--accent-emerald-soft)',
            color: 'var(--accent-emerald)',
            border: '1px solid var(--accent-emerald)',
          }}
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          className="rounded-xl px-3.5 py-2 text-xs font-medium flex items-center gap-2"
          style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Embedded LiveKit Classroom (Built-in Camera, Mic, Screen Share & Instant Chat!) */}
      <div
        data-lk-theme="default"
        className="w-full h-[500px] sm:h-[580px] rounded-2xl overflow-hidden shadow-lg"
        style={{ backgroundColor: '#111111', border: '1px solid var(--border)' }}
      >
        <LiveKitRoom
          video={isHost}
          audio={isHost}
          token={tokenData.token}
          serverUrl={tokenData.serverUrl}
          connect
          onDisconnected={() => {
            if (isHost && lecture.canEdit) {
              // Teacher can rejoin anytime unless they clicked End Live
            }
          }}
          style={{ height: '100%' }}
        >
          <VideoConference />
          <RoomAudioRenderer />
        </LiveKitRoom>
      </div>
    </div>
  );
}
