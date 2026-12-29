import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  Play,
  CheckCircle2,
  Pencil,
  Trash2,
  AlertCircle,
  PlaySquare,
  Layers,
  Radio,
  Lock,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import LectureModal from '../components/lectures/LectureModal';
import Pagination from '../components/ui/Pagination';
import { LectureCardSkeletonGrid } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { apiRequest } from '../lib/api';
import { SUBJECTS, getSubjectStyle } from '../lib/constants';

const PAGE_LIMIT = 9;

export default function LecturesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isStaff = user?.role === 'teacher' || user?.role === 'admin';

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 350);

  const [batchId, setBatchId] = useState(searchParams.get('batchId') || 'all');
  const [batchOptions, setBatchOptions] = useState([]);
  const [subject, setSubject] = useState(searchParams.get('subject') || 'All');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [items, setItems] = useState([]);
  const [enrolledBatchCount, setEnrolledBatchCount] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLecture, setEditingLecture] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    apiRequest('/batches/options')
      .then((res) => setBatchOptions(res?.items || []))
      .catch(() => {});
  }, []);

  const fetchLectures = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
      });
      if (batchId && batchId !== 'all') qs.set('batchId', batchId);
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (subject && subject !== 'All') qs.set('subject', subject);
      if (status && status !== 'all') qs.set('status', status);

      setSearchParams(qs, { replace: true });

      const res = await apiRequest(`/lectures?${qs.toString()}`);
      setItems(res?.items || []);
      if (typeof res?.enrolledBatchCount === 'number') {
        setEnrolledBatchCount(res.enrolledBatchCount);
      }
      setPagination(res?.pagination || null);
    } catch (err) {
      setError(err.message || 'Could not load lectures.');
    } finally {
      setLoading(false);
    }
  }, [page, batchId, debouncedSearch, subject, status, setSearchParams]);

  useEffect(() => {
    fetchLectures();
  }, [fetchLectures]);

  const handleDelete = async (lec) => {
    const ok = window.confirm(`Delete "${lec.title}"? This cannot be undone.`);
    if (!ok) return;
    setDeletingId(lec.id);
    try {
      await apiRequest(`/lectures/${lec.id}`, { method: 'DELETE' });
      fetchLectures();
    } catch (err) {
      setError(err.message || 'Could not delete lecture.');
    } finally {
      setDeletingId(null);
    }
  };

  const statusTabs = isStaff
    ? [
        { id: 'all', label: 'All' },
        { id: 'published', label: 'Published' },
        { id: 'draft', label: 'Drafts' },
      ]
    : [
        { id: 'all', label: 'All' },
        { id: 'watched', label: 'Watched' },
        { id: 'remaining', label: 'Remaining' },
      ];

  return (
    <DashboardLayout
      title={user?.role === 'teacher' ? 'My Lectures' : 'Batch Lectures'}
      subtitle={
        user?.role === 'teacher'
          ? 'Manage recorded lectures and live classes inside your batches.'
          : user?.role === 'admin'
          ? 'Browse and manage all batch lectures.'
          : 'Lectures and live classes from your enrolled batches.'
      }
      actions={
        isStaff ? (
          <button
            type="button"
            onClick={() => {
              setEditingLecture(null);
              setModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Lecture</span>
          </button>
        ) : null
      }
    >
      {/* Toolbar */}
      <div
        className="rounded-2xl p-4 mb-6 space-y-3"
        style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--fg-muted)' }}
            />
            <input
              id="lectures-search"
              name="search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, chapter, subject..."
              aria-label="Search lectures"
              className="w-full h-10 pl-10 pr-4 rounded-xl text-sm focus:outline-none"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                color: 'var(--fg)',
                border: '1px solid var(--border-strong)',
              }}
            />
          </div>

          {batchOptions.length > 0 && (
            <select
              aria-label="Filter by batch"
              value={batchId}
              onChange={(e) => {
                setBatchId(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3 rounded-xl text-xs font-semibold focus:outline-none shrink-0"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                color: 'var(--fg)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <option value="all">All Batches</option>
              {batchOptions.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}

          <div
            className="inline-flex p-1 rounded-xl self-start md:self-auto shrink-0"
            style={{ backgroundColor: 'var(--surface-muted)', border: '1px solid var(--border)' }}
          >
            {statusTabs.map((tab) => {
              const active = status === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatus(tab.id);
                    setPage(1);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--surface)' : 'transparent',
                    color: active ? 'var(--primary)' : 'var(--fg-muted)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {['All', ...SUBJECTS].map((sub) => {
            const active = subject === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  setSubject(sub);
                  setPage(1);
                }}
                className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--primary)' : 'var(--surface-subtle)',
                  color: active ? '#ffffff' : 'var(--fg-secondary)',
                  border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                }}
              >
                {sub}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          className="mb-5 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2"
          style={{ backgroundColor: 'var(--yt-red-soft)', border: '1px solid var(--yt-red)', color: 'var(--yt-red)' }}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LectureCardSkeletonGrid count={PAGE_LIMIT} />
      ) : user?.role === 'student' && enrolledBatchCount === 0 ? (
        <div
          className="rounded-2xl p-12 text-center"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <div
            className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
            style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
            Enroll in a batch first
          </h3>
          <p className="text-xs mt-1 max-w-sm mx-auto" style={{ color: 'var(--fg-muted)' }}>
            You aren&apos;t enrolled in any batch yet. Browse available Class 6 batches to unlock
            recorded lectures and live doubt sessions.
          </p>
          <Link
            to="/batches"
            className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-bold ed-btn-primary"
          >
            <Layers className="w-4 h-4" />
            <span>Browse Batches</span>
          </Link>
        </div>
      ) : items.length === 0 ? (
        <div
          className="rounded-2xl p-12 text-center"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <PlaySquare className="w-10 h-10 mx-auto mb-3 opacity-40" style={{ color: 'var(--primary)' }} />
          <h3 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
            No lectures found
          </h3>
          <p className="text-xs mt-1 max-w-sm mx-auto" style={{ color: 'var(--fg-muted)' }}>
            {debouncedSearch || subject !== 'All' || status !== 'all' || batchId !== 'all'
              ? 'Try clearing your search or switching filters.'
              : isStaff
              ? 'Click "Add Lecture" to add a recorded class or schedule a live stream.'
              : 'New lectures for your enrolled batch will appear here soon.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {items.map((lec) => {
              const badge = getSubjectStyle(lec.subject);
              const isLiveNow = lec.type === 'live' && lec.liveStatus === 'live';
              const canManage = Boolean(lec.canEdit);

              return (
                <div key={lec.id} className="ed-card overflow-hidden flex flex-col">
                  <Link
                    to={`/lectures/${lec.id}`}
                    className="relative aspect-video w-full overflow-hidden group block"
                    style={{
                      background: lec.thumbnailUrl
                        ? 'var(--surface-muted)'
                        : 'linear-gradient(135deg, #1e1b4b 0%, #4f46e5 100%)',
                    }}
                  >
                    {lec.thumbnailUrl ? (
                      <img
                        src={lec.thumbnailUrl}
                        alt={lec.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-white gap-1.5">
                        <Radio className="w-8 h-8 text-amber-300" />
                        <span className="text-xs font-extrabold tracking-wide">
                          {isLiveNow ? 'IN-APP LIVE CLASS' : 'LIVE REPLAY'}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                      <span className="w-11 h-11 rounded-full bg-red-600/92 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </span>
                    </div>

                    {isLiveNow && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-extrabold inline-flex items-center gap-1 animate-pulse">
                        <Radio className="w-3 h-3" />
                        LIVE
                      </span>
                    )}

                    {lec.duration && !isLiveNow && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-semibold">
                        {lec.duration}
                      </span>
                    )}
                  </Link>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                          style={{ backgroundColor: badge.bg, color: badge.color }}
                        >
                          {lec.subject}
                        </span>

                        {isStaff ? (
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={{
                              backgroundColor: lec.isPublished ? 'var(--accent-emerald-soft)' : 'var(--accent-amber-soft)',
                              color: lec.isPublished ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                            }}
                          >
                            {lec.isPublished ? 'Published' : 'Draft'}
                          </span>
                        ) : lec.completed ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: 'var(--accent-emerald)' }}>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Watched
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold" style={{ color: 'var(--accent-amber)' }}>
                            Remaining
                          </span>
                        )}
                      </div>

                      <Link to={`/lectures/${lec.id}`}>
                        <h3 className="text-sm font-bold leading-snug line-clamp-2 hover:underline" style={{ color: 'var(--fg)' }}>
                          {lec.title}
                        </h3>
                      </Link>
                      <p className="text-[11px] mt-1 truncate" style={{ color: 'var(--fg-muted)' }}>
                        {lec.batchName}
                        {isStaff && lec.teacherName ? ` · ${lec.teacherName}` : lec.chapter ? ` · ${lec.chapter}` : ''}
                      </p>
                    </div>

                    <div
                      className="pt-3 flex items-center justify-between gap-2"
                      style={{ borderTop: '1px solid var(--border)' }}
                    >
                      <Link to={`/lectures/${lec.id}`} className="text-xs font-bold" style={{ color: 'var(--link-accent)' }}>
                        {isLiveNow ? 'Join Live →' : 'Watch Lecture →'}
                      </Link>

                      {canManage ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLecture(lec);
                              setModalOpen(true);
                            }}
                            aria-label="Edit lecture"
                            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                            style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === lec.id}
                            onClick={() => handleDelete(lec)}
                            aria-label="Delete lecture"
                            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer disabled:opacity-50"
                            style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : isStaff ? (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--fg-muted)' }}
                          title="Only the uploader, Head Teacher, or Admin can edit/delete"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Locked</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination pagination={pagination} onPageChange={setPage} loading={loading} />
        </>
      )}

      <LectureModal
        open={modalOpen}
        lecture={editingLecture}
        defaultBatchId={batchId !== 'all' ? batchId : ''}
        onClose={() => {
          setModalOpen(false);
          setEditingLecture(null);
        }}
        onSaved={(saved) => {
          // Jump straight into the newly created LiveKit room!
          if (!editingLecture && saved?.provider === 'livekit' && saved?.id) {
            window.location.assign(`/lectures/${saved.id}`);
            return;
          }
          fetchLectures();
        }}
      />
    </DashboardLayout>
  );
}
