import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ExternalLink,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  User,
  Clock,
  FileText,
  Radio,
  Square,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import LectureModal from '../components/lectures/LectureModal';
import LiveDoubtChat from '../components/lectures/LiveDoubtChat';
import LiveRoom from '../components/lectures/LiveRoom';
import { WatchPageSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { getSubjectStyle } from '../lib/constants';

// Load official YouTube IFrame API once globally so we can detect ENDED & >=90% watched
function loadYouTubeApi() {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }
    const existing = document.getElementById('yt-iframe-api');
    if (!existing) {
      const script = document.createElement('script');
      script.id = 'yt-iframe-api';
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    }
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      resolve(window.YT);
    };
  });
}

export default function WatchLecturePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [lecture, setLecture] = useState(null);
  const [upNext, setUpNext] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(false);
  const [liveUpdating, setLiveUpdating] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [autoNotice, setAutoNotice] = useState('');

  const playerHostRef = useRef(null);
  const playerRef = useRef(null);
  const autoCompletedRef = useRef(false);

  const loadLecture = useCallback(async () => {
    setLoading(true);
    setError('');
    setAutoNotice('');
    try {
      const res = await apiRequest(`/lectures/${id}`);
      setLecture(res?.lecture || null);
      setUpNext(res?.upNext || []);
      autoCompletedRef.current = Boolean(res?.lecture?.completed);
    } catch (err) {
      setError(err.message || 'Could not load this lecture.');
      setLecture(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadLecture();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [loadLecture]);

  const markAutoCompleted = useCallback(async () => {
    if (user?.role !== 'student' || autoCompletedRef.current || !id) return;
    autoCompletedRef.current = true;
    try {
      await apiRequest(`/progress/${id}`, {
        method: 'PUT',
        body: { completed: true },
      });
      setLecture((prev) => (prev ? { ...prev, completed: true } : prev));
      setAutoNotice('Marked as completed automatically!');
      setTimeout(() => setAutoNotice(''), 5000);
    } catch {
      autoCompletedRef.current = false;
    }
  }, [user?.role, id]);

  // Mount YouTube IFrame Player API for ENDED + 90% auto-complete tracking
  useEffect(() => {
    if (!lecture?.youtubeVideoId || !playerHostRef.current) return undefined;
    let cancelled = false;
    let progressTimer = null;

    loadYouTubeApi().then((YT) => {
      if (cancelled || !playerHostRef.current) return;

      if (playerRef.current?.destroy) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
      }

      playerRef.current = new YT.Player(playerHostRef.current, {
        videoId: lecture.youtubeVideoId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onStateChange: (event) => {
            // 0 = ENDED
            if (event.data === YT.PlayerState.ENDED) {
              markAutoCompleted();
            }
            // 1 = PLAYING -> check >= 90% watched every 5s
            if (event.data === YT.PlayerState.PLAYING && user?.role === 'student') {
              if (!progressTimer) {
                progressTimer = setInterval(() => {
                  try {
                    const dur = playerRef.current?.getDuration?.() || 0;
                    const cur = playerRef.current?.getCurrentTime?.() || 0;
                    if (dur > 30 && cur / dur >= 0.9) {
                      markAutoCompleted();
                      clearInterval(progressTimer);
                      progressTimer = null;
                    }
                  } catch {
                    // ignore
                  }
                }, 5000);
              }
            } else if (progressTimer) {
              clearInterval(progressTimer);
              progressTimer = null;
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      if (progressTimer) clearInterval(progressTimer);
      if (playerRef.current?.destroy) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, [lecture?.youtubeVideoId, user?.role, markAutoCompleted]);

  const handleToggleCompleted = async () => {
    if (!lecture) return;
    setToggling(true);
    try {
      const nextCompleted = !lecture.completed;
      const res = await apiRequest(`/progress/${lecture.id}`, {
        method: 'PUT',
        body: { completed: nextCompleted },
      });
      autoCompletedRef.current = Boolean(res?.completed);
      setLecture((prev) => (prev ? { ...prev, completed: Boolean(res?.completed) } : prev));
    } catch (err) {
      setError(err.message || 'Could not update progress.');
    } finally {
      setToggling(false);
    }
  };

  const handleLiveStatusChange = async (nextStatus) => {
    if (!lecture) return;
    setLiveUpdating(true);
    try {
      await apiRequest(`/lectures/${lecture.id}`, {
        method: 'PATCH',
        body: { liveStatus: nextStatus },
      });
      setLecture((prev) => (prev ? { ...prev, liveStatus: nextStatus } : prev));
    } catch (err) {
      setError(err.message || 'Could not update live status.');
    } finally {
      setLiveUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!lecture) return;
    const ok = window.confirm(`Delete "${lecture.title}"?`);
    if (!ok) return;
    try {
      await apiRequest(`/lectures/${lecture.id}`, { method: 'DELETE' });
      navigate('/lectures', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not delete lecture.');
    }
  };

  const badge = lecture ? getSubjectStyle(lecture.subject) : null;
  const isLiveNow = lecture?.type === 'live' && lecture?.liveStatus === 'live';
  const useLiveKitRoom = lecture?.provider === 'livekit' && isLiveNow;

  return (
    <DashboardLayout
      title={lecture?.title || 'Watch Lecture'}
      subtitle={lecture ? `${lecture.batchName} · ${lecture.subject}` : ''}
      actions={
        <Link
          to="/lectures"
          className="px-3 py-2 rounded-lg text-xs font-semibold ed-btn-secondary inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Back to Lectures</span>
        </Link>
      }
    >
      {loading ? (
        <WatchPageSkeleton />
      ) : error && !lecture ? (
        <div
          className="rounded-2xl p-10 text-center space-y-3"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <AlertCircle className="w-10 h-10 mx-auto" style={{ color: 'var(--yt-red)' }} />
          <h2 className="text-lg font-bold" style={{ color: 'var(--fg)' }}>{error}</h2>
          <Link to="/batches" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-sm font-semibold ed-btn-primary">
            <span>Browse Batches</span>
          </Link>
        </div>
      ) : lecture ? (
        <div className={useLiveKitRoom ? 'space-y-5' : 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start'}>
          {/* Left / Full Width for LiveKit Room */}
          <div className={useLiveKitRoom ? 'space-y-4' : 'xl:col-span-8 space-y-4'}>
            {useLiveKitRoom ? (
              <LiveRoom
                lecture={lecture}
                onEnded={() => setLecture((prev) => (prev ? { ...prev, liveStatus: 'ended', egressId: '' } : prev))}
              />
            ) : lecture.youtubeVideoId ? (
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-lg">
                <div ref={playerHostRef} className="w-full h-full" />
                {user?.role === 'student' && (
                  <div
                    className="pointer-events-none select-none absolute bottom-14 right-3 px-2.5 py-1 rounded-md text-[10px] font-semibold tracking-wide"
                    style={{
                      backgroundColor: 'rgba(0,0,0,0.34)',
                      color: 'rgba(255,255,255,0.62)',
                    }}
                  >
                    {user.name} · {user.email}
                  </div>
                )}
              </div>
            ) : (
              <div
                className="aspect-video w-full rounded-2xl flex flex-col items-center justify-center p-6 text-center"
                style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
              >
                <Radio className="w-9 h-9 mb-2 opacity-40" style={{ color: 'var(--primary)' }} />
                <p className="text-sm font-bold" style={{ color: 'var(--fg)' }}>
                  This live class has ended
                </p>
                <p className="text-xs mt-1 max-w-sm" style={{ color: 'var(--fg-muted)' }}>
                  {lecture.canEdit
                    ? 'Click Edit to attach the YouTube replay link so students can watch it anytime.'
                    : 'The teacher will attach the recorded replay link soon.'}
                </p>
              </div>
            )}

            {autoNotice && (
              <div
                className="rounded-xl px-4 py-2.5 text-xs font-bold flex items-center gap-2"
                style={{
                  backgroundColor: 'var(--accent-emerald-soft)',
                  color: 'var(--accent-emerald)',
                  border: '1px solid var(--accent-emerald)',
                }}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{autoNotice}</span>
              </div>
            )}

            {/* Lecture Info Card */}
            <div
              className="rounded-2xl p-5 sm:p-6 space-y-4"
              style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {isLiveNow && (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 animate-pulse">
                        <Radio className="w-3 h-3" />
                        LIVE NOW
                      </span>
                    )}
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={{ backgroundColor: badge.bg, color: badge.color }}
                    >
                      {lecture.subject}
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                      style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--fg-secondary)' }}
                    >
                      {lecture.batchName}
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-extrabold leading-snug" style={{ color: 'var(--fg)' }}>
                    {lecture.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--fg-muted)' }}>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      <span>{lecture.teacherName}</span>
                    </span>
                    {lecture.duration && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{lecture.duration}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Role Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {user?.role === 'student' && (
                    <button
                      type="button"
                      disabled={toggling}
                      onClick={handleToggleCompleted}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                      style={{
                        backgroundColor: lecture.completed ? 'var(--accent-emerald-soft)' : 'var(--primary)',
                        color: lecture.completed ? 'var(--accent-emerald)' : '#ffffff',
                        border: lecture.completed ? '1px solid var(--accent-emerald)' : '1px solid var(--primary)',
                      }}
                    >
                      {toggling ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : lecture.completed ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                      <span>{lecture.completed ? 'Completed' : 'Mark Completed'}</span>
                    </button>
                  )}

                  {lecture.canEdit && isLiveNow && !useLiveKitRoom && (
                    <button
                      type="button"
                      disabled={liveUpdating}
                      onClick={() => handleLiveStatusChange('ended')}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold ed-btn-dark inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>End Live</span>
                    </button>
                  )}

                  {lecture.canEdit && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditOpen(true)}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold ed-btn-secondary inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDelete}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)', border: '1px solid var(--border)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {lecture.description && (
                <div className="pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                  <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--fg-muted)' }}>
                    Lecture Notes
                  </h3>
                  <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--fg-secondary)' }}>
                    {lecture.description}
                  </p>
                </div>
              )}

              {lecture.resources?.length > 0 && (
                <div className="pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                  <h3 className="text-xs font-bold uppercase tracking-wider mb-2.5" style={{ color: 'var(--fg-muted)' }}>
                    Resources &amp; Links
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {lecture.resources.map((res, i) => (
                      <a
                        key={`${res.url}-${i}`}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold ed-btn-secondary"
                      >
                        <FileText className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
                        <span>{res.title}</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (hidden during full-width LiveKit room, which has built-in instant chat!) */}
          {!useLiveKitRoom && (
          <aside className="xl:col-span-4 space-y-5">
            <LiveDoubtChat
              lectureId={lecture.id}
              isStaffOwner={Boolean(lecture.isBatchStaff)}
            />

            <div
              className="rounded-2xl p-4 sm:p-5"
              style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
            >
              <h3 className="text-sm font-extrabold mb-3.5" style={{ color: 'var(--fg)' }}>
                Up Next in Batch
              </h3>
              {upNext.length === 0 ? (
                <p className="text-xs py-4 text-center" style={{ color: 'var(--fg-muted)' }}>
                  No other lectures in this batch yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upNext.map((item) => (
                    <Link
                      key={item.id}
                      to={`/lectures/${item.id}`}
                      className="flex items-start gap-3 p-2 rounded-xl"
                      style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
                    >
                      <div className="relative w-24 aspect-video rounded-lg overflow-hidden shrink-0">
                        <img src={item.thumbnailUrl} alt={item.title} className="w-full h-full object-cover" />
                        {item.type === 'live' && item.liveStatus === 'live' ? (
                          <span className="absolute top-1 left-1 px-1 py-0.2 rounded bg-red-600 text-white text-[9px] font-bold">
                            LIVE
                          </span>
                        ) : item.duration ? (
                          <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/80 text-white text-[9px] font-semibold">
                            {item.duration}
                          </span>
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold leading-snug line-clamp-2" style={{ color: 'var(--fg)' }}>
                          {item.title}
                        </div>
                        <div className="text-[11px] mt-1" style={{ color: 'var(--fg-muted)' }}>
                          {item.subject}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </aside>
          )}
        </div>
      ) : null}

      <LectureModal
        open={editOpen}
        lecture={lecture}
        onClose={() => setEditOpen(false)}
        onSaved={loadLecture}
      />
    </DashboardLayout>
  );
}
