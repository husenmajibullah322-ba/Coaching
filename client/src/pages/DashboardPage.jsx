import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PlaySquare,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
  FileEdit,
  Plus,
  ArrowRight,
  Play,
  AlertCircle,
  Layers,
  Radio,
  Crown,
  Lock,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import LectureModal from '../components/lectures/LectureModal';
import { KpiSkeletonGrid, LectureListSkeleton, SkeletonBox } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { getSubjectStyle } from '../lib/constants';

function KpiCard({ label, value, hint, icon: Icon, bg, color }) {
  return (
    <div
      className="rounded-2xl p-5"
      style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold" style={{ color: 'var(--fg-muted)' }}>
          {label}
        </span>
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: bg, color }}
        >
          <Icon className="w-4.5 h-4.5" />
        </div>
      </div>
      <div className="text-2xl sm:text-3xl font-extrabold leading-none" style={{ color: 'var(--fg)' }}>
        {value}
      </div>
      {hint && (
        <div className="text-[11px] mt-1.5 font-medium" style={{ color: 'var(--fg-muted)' }}>
          {hint}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [lectureModalOpen, setLectureModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/progress/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message || 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickToggle = async (lectureId) => {
    setTogglingId(lectureId);
    try {
      await apiRequest(`/progress/${lectureId}/toggle`, { method: 'POST' });
      await loadDashboard();
    } catch {
      // ignore silently
    } finally {
      setTogglingId(null);
    }
  };

  const canAddLecture = user?.role === 'teacher' || user?.role === 'admin';

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name?.split(' ')[0] || 'Learner'}`}
      subtitle={
        user?.role === 'student'
          ? 'Track your Class 6 lectures and keep moving forward.'
          : user?.role === 'teacher'
          ? 'Overview of your own lectures and student completions.'
          : 'Institute overview for students, teachers, and lectures.'
      }
      actions={
        canAddLecture ? (
          <button
            type="button"
            onClick={() => setLectureModalOpen(true)}
            className="px-3.5 py-2 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Lecture</span>
          </button>
        ) : null
      }
    >
      {error && (
        <div
          className="mb-5 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2"
          style={{
            backgroundColor: 'var(--yt-red-soft)',
            border: '1px solid var(--yt-red)',
            color: 'var(--yt-red)',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <KpiSkeletonGrid count={4} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl p-5" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
              <SkeletonBox className="h-5 w-40 mb-4" />
              <LectureListSkeleton count={4} />
            </div>
            <div className="lg:col-span-5 rounded-2xl p-5" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}>
              <SkeletonBox className="h-5 w-36 mb-4" />
              <LectureListSkeleton count={4} />
            </div>
          </div>
        </div>
      ) : data?.role === 'student' && data?.enrolledBatchCount === 0 ? (
        <div
          className="rounded-2xl p-10 sm:p-14 text-center max-w-xl mx-auto mt-6"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <div
            className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
            style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            <Layers className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold" style={{ color: 'var(--fg)' }}>
            You haven&apos;t joined a batch yet
          </h2>
          <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
            Enroll in a Class 6 batch to unlock its recorded lectures, live classes, doubt chat,
            and progress tracking.
          </p>
          <Link
            to="/batches"
            className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold ed-btn-primary"
          >
            <Layers className="w-4 h-4" />
            <span>Explore Batches</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : data?.role === 'student' ? (
        <div className="space-y-6">
          {/* Live Now Banner */}
          {data.liveNow?.length > 0 && (
            <div className="space-y-2.5">
              {data.liveNow.map((live) => (
                <Link
                  key={live.id}
                  to={`/lectures/${live.id}`}
                  className="rounded-2xl p-4 flex items-center justify-between gap-4 transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: 'var(--yt-red-soft)',
                    border: '1px solid var(--yt-red)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 animate-pulse">
                      <Radio className="w-3.5 h-3.5" />
                      LIVE
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold truncate" style={{ color: 'var(--fg)' }}>
                        {live.title}
                      </div>
                      <div className="text-xs font-medium" style={{ color: 'var(--yt-red)' }}>
                        {live.subject} · Tap to join live class &amp; ask doubts
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--yt-red)' }} />
                </Link>
              ))}
            </div>
          )}
          {/* Student KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total Lectures"
              value={data.stats.total}
              hint="Published Class 6 classes"
              icon={PlaySquare}
              bg="var(--primary-soft)"
              color="var(--primary)"
            />
            <KpiCard
              label="Watched"
              value={data.stats.watched}
              hint="Completed so far"
              icon={CheckCircle2}
              bg="var(--accent-emerald-soft)"
              color="var(--accent-emerald)"
            />
            <KpiCard
              label="Remaining"
              value={data.stats.remaining}
              hint="Left to finish"
              icon={Clock}
              bg="var(--accent-amber-soft)"
              color="var(--accent-amber)"
            />
            <KpiCard
              label="Progress"
              value={`${data.stats.percent}%`}
              hint="Keep going every day"
              icon={TrendingUp}
              bg="var(--accent-sky-soft)"
              color="var(--accent-sky)"
            />
          </div>

          {/* Progress Bar Strip */}
          <div
            className="rounded-2xl p-5"
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold" style={{ color: 'var(--fg)' }}>
                Your Course Completion
              </span>
              <span className="font-extrabold" style={{ color: 'var(--primary)' }}>
                {data.stats.watched} of {data.stats.total} lectures ({data.stats.percent}%)
              </span>
            </div>
            <div
              className="h-2.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--surface-strong)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${data.stats.percent}%`,
                  background: 'linear-gradient(90deg, #4f46e5 0%, #10b981 100%)',
                }}
              />
            </div>
          </div>

          {/* Latest Videos + Remaining Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div
              className="lg:col-span-7 rounded-2xl p-5"
              style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
                  Latest Videos
                </h2>
                <Link
                  to="/lectures"
                  className="text-xs font-bold inline-flex items-center gap-1"
                  style={{ color: 'var(--primary)' }}
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data.latestLectures.length === 0 ? (
                <p className="text-sm py-8 text-center" style={{ color: 'var(--fg-muted)' }}>
                  No lectures published yet. Check back soon!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.latestLectures.map((lec) => {
                    const badge = getSubjectStyle(lec.subject);
                    return (
                      <Link
                        key={lec.id}
                        to={`/lectures/${lec.id}`}
                        className="rounded-xl overflow-hidden group block transition-transform hover:-translate-y-0.5"
                        style={{
                          backgroundColor: 'var(--surface-subtle)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div className="relative aspect-video overflow-hidden">
                          <img
                            src={lec.thumbnailUrl}
                            alt={lec.title}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/15">
                            <span className="w-10 h-10 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow">
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            </span>
                          </div>
                          {lec.duration && (
                            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-semibold">
                              {lec.duration}
                            </span>
                          )}
                        </div>
                        <div className="p-3">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                              style={{ backgroundColor: badge.bg, color: badge.color }}
                            >
                              {lec.subject}
                            </span>
                            {lec.completed && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10px] font-bold"
                                style={{ color: 'var(--accent-emerald)' }}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Watched
                              </span>
                            )}
                          </div>
                          <h3 className="text-xs font-bold line-clamp-2" style={{ color: 'var(--fg)' }}>
                            {lec.title}
                          </h3>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-5">
              {/* Remaining Videos Queue */}
              <div
                className="rounded-2xl p-5"
                style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
                    Remaining Videos
                  </h2>
                  <Link
                    to="/lectures?status=remaining"
                    className="text-xs font-bold"
                    style={{ color: 'var(--accent-amber)' }}
                  >
                    See queue →
                  </Link>
                </div>

                {data.remainingLectures.length === 0 ? (
                  <p className="text-sm py-6 text-center font-medium" style={{ color: 'var(--accent-emerald)' }}>
                    All caught up! Every published lecture is watched.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.remainingLectures.map((lec) => (
                      <div
                        key={lec.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl"
                        style={{
                          backgroundColor: 'var(--surface-subtle)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <Link to={`/lectures/${lec.id}`} className="w-20 aspect-video rounded-lg overflow-hidden shrink-0">
                          <img
                            src={lec.thumbnailUrl}
                            alt={lec.title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <Link to={`/lectures/${lec.id}`} className="flex-1 min-w-0">
                          <div className="text-xs font-bold truncate" style={{ color: 'var(--fg)' }}>
                            {lec.title}
                          </div>
                          <div className="text-[11px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                            {lec.subject}{lec.duration ? ` · ${lec.duration}` : ''}
                          </div>
                        </Link>
                        <button
                          type="button"
                          disabled={togglingId === lec.id}
                          onClick={() => handleQuickToggle(lec.id)}
                          title="Mark as watched"
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          style={{
                            backgroundColor: 'var(--accent-emerald-soft)',
                            color: 'var(--accent-emerald)',
                          }}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Subject Breakdown */}
              {data.subjectProgress?.length > 0 && (
                <div
                  className="rounded-2xl p-5"
                  style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
                >
                  <h2 className="text-base font-bold mb-4" style={{ color: 'var(--fg)' }}>
                    Subject Progress
                  </h2>
                  <div className="space-y-3.5">
                    {data.subjectProgress.map((sub) => (
                      <div key={sub.subject}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold" style={{ color: 'var(--fg)' }}>
                            {sub.subject}
                          </span>
                          <span style={{ color: 'var(--fg-muted)' }}>
                            {sub.watched}/{sub.total} ({sub.percent}%)
                          </span>
                        </div>
                        <div
                          className="h-2 rounded-full overflow-hidden"
                          style={{ backgroundColor: 'var(--surface-strong)' }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${sub.percent}%`, backgroundColor: 'var(--primary)' }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : data?.role === 'teacher' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="My Batches"
              value={data.stats.myBatches ?? 0}
              hint={`${data.stats.enrolledStudents ?? 0} enrolled students`}
              icon={Layers}
              bg="var(--accent-sky-soft)"
              color="var(--accent-sky)"
            />
            <KpiCard
              label="Batch Lectures"
              value={data.stats.totalLectures}
              hint="Across your batches"
              icon={PlaySquare}
              bg="var(--primary-soft)"
              color="var(--primary)"
            />
            <KpiCard
              label="Published"
              value={data.stats.publishedLectures}
              hint="Live for students"
              icon={CheckCircle2}
              bg="var(--accent-emerald-soft)"
              color="var(--accent-emerald)"
            />
            <KpiCard
              label="Drafts"
              value={data.stats.draftLectures}
              hint="Unpublished videos"
              icon={FileEdit}
              bg="var(--accent-amber-soft)"
              color="var(--accent-amber)"
            />
          </div>

          {/* Clickable My Batches Section */}
          <div
            className="rounded-2xl p-5"
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
                My Batches
              </h2>
              <Link to="/batches" className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                Manage Batches →
              </Link>
            </div>
            {!data.myBatches?.length ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm" style={{ color: 'var(--fg-muted)' }}>
                  You don&apos;t have any batches yet. Create one or ask a Head Teacher to add you.
                </p>
                <Link
                  to="/batches"
                  className="inline-flex px-4 py-2 rounded-lg text-xs font-bold ed-btn-primary"
                >
                  + Create Batch
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.myBatches.map((b) => (
                  <Link
                    key={b.id}
                    to={`/lectures?batchId=${b.id}`}
                    className="rounded-xl p-4 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={{
                            backgroundColor: b.isHeadTeacher
                              ? 'var(--accent-amber-soft)'
                              : 'var(--primary-soft)',
                            color: b.isHeadTeacher ? 'var(--accent-amber)' : 'var(--primary)',
                          }}
                        >
                          {b.isHeadTeacher && <Crown className="w-2.5 h-2.5" />}
                          {b.isHeadTeacher ? 'Head' : 'Co-Teacher'}
                        </span>
                        <span className="text-[11px] font-medium" style={{ color: 'var(--fg-muted)' }}>
                          {b.teacherCount} teacher{b.teacherCount > 1 ? 's' : ''}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold truncate" style={{ color: 'var(--fg)' }}>
                        {b.name}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2.5" style={{ borderTop: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--fg-muted)' }}>
                        {b.lectureCount} videos · {b.studentCount} students
                      </span>
                      <span className="font-bold" style={{ color: 'var(--link-accent)' }}>
                        Open →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div
            className="rounded-2xl p-5"
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
                Recent Batch Lectures
              </h2>
              <Link to="/lectures" className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                View All →
              </Link>
            </div>
            {data.recentLectures.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm" style={{ color: 'var(--fg-muted)' }}>
                  No lectures added in your batches yet.
                </p>
                <button
                  type="button"
                  onClick={() => setLectureModalOpen(true)}
                  className="px-4 py-2 rounded-lg text-xs font-bold ed-btn-primary cursor-pointer"
                >
                  + Add Your First Lecture
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.recentLectures.map((lec) => (
                  <Link
                    key={lec.id}
                    to={`/lectures/${lec.id}`}
                    className="flex items-center gap-3.5 p-2.5 rounded-xl transition-colors"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <img
                      src={lec.thumbnailUrl}
                      alt={lec.title}
                      className="w-24 aspect-video rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold truncate" style={{ color: 'var(--fg)' }}>
                        {lec.title}
                      </div>
                      <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--fg-muted)' }}>
                        {lec.batchName} · {lec.subject}{lec.duration ? ` · ${lec.duration}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!lec.canEdit && (
                        <span
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--fg-muted)' }}
                        >
                          <Lock className="w-2.5 h-2.5" />
                          View
                        </span>
                      )}
                      {lec.type === 'live' && lec.liveStatus === 'live' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white animate-pulse">
                          LIVE
                        </span>
                      ) : (
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                          style={{
                            backgroundColor: lec.isPublished ? 'var(--accent-emerald-soft)' : 'var(--accent-amber-soft)',
                            color: lec.isPublished ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                          }}
                        >
                          {lec.isPublished ? 'Live' : 'Draft'}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : data?.role === 'admin' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total Students"
              value={data.stats.totalStudents}
              hint="Registered learners"
              icon={Users}
              bg="var(--primary-soft)"
              color="var(--primary)"
            />
            <KpiCard
              label="Teachers"
              value={data.stats.totalTeachers}
              hint={`${data.stats.activeTeachers} active`}
              icon={Users}
              bg="var(--accent-emerald-soft)"
              color="var(--accent-emerald)"
            />
            <KpiCard
              label="Published Lectures"
              value={data.stats.publishedLectures}
              hint="Visible to students"
              icon={PlaySquare}
              bg="var(--accent-sky-soft)"
              color="var(--accent-sky)"
            />
            <KpiCard
              label="Draft Lectures"
              value={data.stats.draftLectures}
              hint={`${data.stats.totalLectures} total`}
              icon={FileEdit}
              bg="var(--accent-amber-soft)"
              color="var(--accent-amber)"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div
              className="lg:col-span-7 rounded-2xl p-5"
              style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
                  Recent Lectures
                </h2>
                <Link to="/lectures" className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                  Manage Lectures →
                </Link>
              </div>
              {data.recentLectures.length === 0 ? (
                <p className="text-sm py-8 text-center" style={{ color: 'var(--fg-muted)' }}>
                  No lectures added yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.recentLectures.map((lec) => (
                    <Link
                      key={lec.id}
                      to={`/lectures/${lec.id}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl"
                      style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
                    >
                      <img src={lec.thumbnailUrl} alt={lec.title} className="w-20 aspect-video rounded-lg object-cover shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold truncate" style={{ color: 'var(--fg)' }}>
                          {lec.title}
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
                          {lec.subject}{lec.duration ? ` · ${lec.duration}` : ''}
                        </div>
                      </div>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                        style={{
                          backgroundColor: lec.isPublished ? 'var(--accent-emerald-soft)' : 'var(--accent-amber-soft)',
                          color: lec.isPublished ? 'var(--accent-emerald)' : 'var(--accent-amber)',
                        }}
                      >
                        {lec.isPublished ? 'Live' : 'Draft'}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div
              className="lg:col-span-5 rounded-2xl p-5"
              style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold" style={{ color: 'var(--fg)' }}>
                  Faculty Snapshot
                </h2>
                <Link to="/teachers" className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                  Manage Teachers →
                </Link>
              </div>
              {data.recentTeachers.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-sm" style={{ color: 'var(--fg-muted)' }}>
                    No teacher accounts created yet.
                  </p>
                  <Link
                    to="/teachers"
                    className="inline-flex px-4 py-2 rounded-lg text-xs font-bold ed-btn-primary"
                  >
                    + Add Teacher
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.recentTeachers.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl"
                      style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate" style={{ color: 'var(--fg)' }}>
                          {t.name}
                        </div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--fg-muted)' }}>
                          {t.email}
                        </div>
                      </div>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                        style={{
                          backgroundColor: t.isActive ? 'var(--accent-emerald-soft)' : 'var(--yt-red-soft)',
                          color: t.isActive ? 'var(--accent-emerald)' : 'var(--yt-red)',
                        }}
                      >
                        {t.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <LectureModal
        open={lectureModalOpen}
        onClose={() => setLectureModalOpen(false)}
        onSaved={loadDashboard}
      />
    </DashboardLayout>
  );
}
