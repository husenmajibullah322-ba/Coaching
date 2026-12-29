import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Layers,
  PlaySquare,
  Users,
  CheckCircle2,
  Pencil,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  ArrowRight,
  UserPlus,
  Crown,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import ManageBatchTeachersModal from '../components/batches/ManageBatchTeachersModal';
import Pagination from '../components/ui/Pagination';
import { LectureCardSkeletonGrid } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { apiRequest } from '../lib/api';

const PAGE_LIMIT = 9;
const EMPTY_BATCH = { name: '', description: '', price: 0, isActive: true };

export default function BatchesPage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'teacher' || user?.role === 'admin';

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [tab, setTab] = useState(isStaff ? 'all' : 'all');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [enrollingId, setEnrollingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [teachersBatch, setTeachersBatch] = useState(null);
  const [form, setForm] = useState(EMPTY_BATCH);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
      });
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (tab !== 'all') qs.set('tab', tab);

      const res = await apiRequest(`/batches?${qs.toString()}`);
      setItems(res?.items || []);
      setPagination(res?.pagination || null);
    } catch (err) {
      setError(err.message || 'Could not load batches.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, tab]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const openCreate = () => {
    setEditingBatch(null);
    setForm(EMPTY_BATCH);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (batch) => {
    setEditingBatch(batch);
    setForm({
      name: batch.name || '',
      description: batch.description || '',
      price: batch.price ?? 0,
      isActive: Boolean(batch.isActive),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (form.name.trim().length < 3) {
      setFormError('Batch name must be at least 3 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editingBatch) {
        await apiRequest(`/batches/${editingBatch.id}`, {
          method: 'PATCH',
          body: {
            name: form.name.trim(),
            description: form.description.trim(),
            price: Number(form.price) || 0,
            isActive: form.isActive,
          },
        });
      } else {
        await apiRequest('/batches', {
          method: 'POST',
          body: {
            name: form.name.trim(),
            description: form.description.trim(),
            price: Number(form.price) || 0,
            isActive: form.isActive,
          },
        });
      }
      setModalOpen(false);
      loadBatches();
    } catch (err) {
      setFormError(err.message || 'Could not save batch.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (batch) => {
    const ok = window.confirm(
      `Delete batch "${batch.name}" and all its lectures? This cannot be undone.`
    );
    if (!ok) return;
    try {
      await apiRequest(`/batches/${batch.id}`, { method: 'DELETE' });
      loadBatches();
    } catch (err) {
      setError(err.message || 'Could not delete batch.');
    }
  };

  const handleEnroll = async (batch) => {
    setEnrollingId(batch.id);
    setError('');
    try {
      const res = await apiRequest(`/batches/${batch.id}/enroll`, { method: 'POST' });
      setNotice(res?.message || `Enrolled in ${batch.name}!`);
      setTimeout(() => setNotice(''), 4000);
      loadBatches();
    } catch (err) {
      setError(err.message || 'Could not enroll right now.');
    } finally {
      setEnrollingId(null);
    }
  };

  const tabs = isStaff
    ? [
        { id: 'all', label: 'All' },
        { id: 'active', label: 'Active' },
        { id: 'inactive', label: 'Inactive' },
      ]
    : [
        { id: 'all', label: 'All Batches' },
        { id: 'enrolled', label: 'My Batches' },
        { id: 'available', label: 'Available' },
      ];

  return (
    <DashboardLayout
      title={user?.role === 'teacher' ? 'My Batches' : 'Batches'}
      subtitle={
        user?.role === 'student'
          ? 'Enroll in a batch to unlock its recorded lectures and live classes.'
          : user?.role === 'teacher'
          ? 'Create and manage your coaching batches.'
          : 'Manage all batches created by faculty.'
      }
      actions={
        isStaff ? (
          <button
            type="button"
            onClick={openCreate}
            className="px-3.5 py-2 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Create Batch</span>
          </button>
        ) : null
      }
    >
      {/* Toolbar */}
      <div
        className="rounded-2xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center gap-3"
        style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--fg-muted)' }}
          />
          <input
            id="batches-search"
            name="search"
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search batches..."
            aria-label="Search batches"
            className="w-full h-10 pl-10 pr-4 rounded-xl text-sm focus:outline-none"
            style={{
              backgroundColor: 'var(--surface-subtle)',
              color: 'var(--fg)',
              border: '1px solid var(--border-strong)',
            }}
          />
        </div>

        <div
          className="inline-flex p-1 rounded-xl self-start sm:self-auto shrink-0"
          style={{
            backgroundColor: 'var(--surface-muted)',
            border: '1px solid var(--border)',
          }}
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setPage(1);
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--surface)' : 'transparent',
                  color: active ? 'var(--primary)' : 'var(--fg-muted)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div
          className="mb-5 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2"
          style={{
            backgroundColor: 'var(--accent-emerald-soft)',
            color: 'var(--accent-emerald)',
            border: '1px solid var(--accent-emerald)',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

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
        <LectureCardSkeletonGrid count={6} />
      ) : items.length === 0 ? (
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
            No batches found
          </h3>
          <p className="text-xs mt-1 max-w-sm mx-auto" style={{ color: 'var(--fg-muted)' }}>
            {debouncedSearch || tab !== 'all'
              ? 'Try clearing your search or switching tabs.'
              : isStaff
              ? 'Click "Create Batch" to launch your first Class 6 batch.'
              : 'Batches created by teachers will appear here.'}
          </p>
          {isStaff && !debouncedSearch && (
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 px-5 py-2.5 rounded-lg text-xs font-bold ed-btn-primary cursor-pointer"
            >
              + Create First Batch
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {items.map((b) => {
              const canManage = user?.role === 'admin' || Boolean(b.isHeadTeacher);

              return (
                <div key={b.id} className="ed-card p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--primary-soft)',
                          color: 'var(--primary)',
                        }}
                      >
                        <Layers className="w-5 h-5" />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                          style={{
                            backgroundColor: b.price > 0 ? 'var(--accent-amber-soft)' : 'var(--accent-emerald-soft)',
                            color: b.price > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)',
                          }}
                        >
                          {b.price > 0 ? `₹${b.price}` : 'Free'}
                        </span>
                        {user?.role === 'teacher' && (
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
                        )}
                        {isStaff && !b.isActive && (
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
                          >
                            Inactive
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="text-base font-extrabold tracking-tight" style={{ color: 'var(--fg)' }}>
                      {b.name}
                    </h3>
                    <p className="text-[11px] font-medium mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                      Head: {b.teacherName}{b.teacherCount > 1 ? ` (+${b.teacherCount - 1} co-teacher${b.teacherCount > 2 ? 's' : ''})` : ''}
                    </p>
                    {b.description && (
                      <p className="text-xs mt-2.5 leading-relaxed line-clamp-3" style={{ color: 'var(--fg-secondary)' }}>
                        {b.description}
                      </p>
                    )}

                    <div className="flex items-center gap-4 mt-4 text-xs font-medium" style={{ color: 'var(--fg-muted)' }}>
                      <span className="inline-flex items-center gap-1">
                        <PlaySquare className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
                        <span>{b.lectureCount} lectures</span>
                      </span>
                      {isStaff && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" style={{ color: 'var(--accent-emerald)' }} />
                          <span>{b.studentCount} students</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="mt-5 pt-4 flex items-center justify-between gap-2"
                    style={{ borderTop: '1px solid var(--border)' }}
                  >
                    {user?.role === 'student' ? (
                      b.enrolled ? (
                        <Link
                          to={`/lectures?batchId=${b.id}`}
                          className="w-full h-9 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          style={{
                            backgroundColor: 'var(--accent-emerald-soft)',
                            color: 'var(--accent-emerald)',
                            border: '1px solid var(--accent-emerald)',
                          }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Open Lectures</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={enrollingId === b.id}
                          onClick={() => handleEnroll(b)}
                          className="w-full h-9 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {enrollingId === b.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Enroll Now</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )
                    ) : (
                      <>
                        <Link
                          to={`/lectures?batchId=${b.id}`}
                          className="text-xs font-bold inline-flex items-center gap-1"
                          style={{ color: 'var(--link-accent)' }}
                        >
                          <span>View Lectures</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        {canManage && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setTeachersBatch(b)}
                              title="Manage co-teachers"
                              aria-label="Manage co-teachers"
                              className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                              style={{ backgroundColor: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' }}
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Teachers</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(b)}
                              aria-label="Edit batch"
                              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                              style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(b)}
                              aria-label="Delete batch"
                              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                              style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination pagination={pagination} onPageChange={setPage} loading={loading} />
        </>
      )}

      {/* Create / Edit Batch Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 backdrop-blur-sm"
            style={{ backgroundColor: 'rgba(15,23,42,0.6)' }}
            onClick={() => setModalOpen(false)}
          />
          <div
            className="relative w-full max-w-md rounded-2xl overflow-hidden ed-elevated"
            style={{ backgroundColor: 'var(--surface)' }}
            role="dialog"
            aria-modal="true"
            aria-label={editingBatch ? 'Edit Batch' : 'Create Batch'}
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface-subtle)' }}
            >
              <h2 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
                {editingBatch ? 'Edit Batch' : 'Create New Batch'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                style={{ border: '1px solid var(--border)', color: 'var(--fg)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5">
              {formError && (
                <div
                  className="rounded-xl px-3.5 py-2 text-xs font-medium"
                  style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
                >
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="batch-name" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Batch Name *
                </label>
                <input
                  id="batch-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. JNVST 2027 Mission Batch"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                />
              </div>

              <div>
                <label htmlFor="batch-desc" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Description
                </label>
                <textarea
                  id="batch-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="What subjects & classes this batch covers..."
                  className="w-full p-3 rounded-xl text-sm focus:outline-none resize-none"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                />
              </div>

              <div>
                <label htmlFor="batch-price" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Price (₹) — 0 for Free
                </label>
                <input
                  id="batch-price"
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: 'var(--fg-secondary)' }}>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="w-4 h-4 rounded accent-indigo-600"
                />
                <span>Active (open for students)</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold ed-btn-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingBatch ? 'Save Changes' : 'Create Batch'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ManageBatchTeachersModal
        open={Boolean(teachersBatch)}
        batch={teachersBatch}
        onClose={() => setTeachersBatch(null)}
        onChanged={loadBatches}
      />
    </DashboardLayout>
  );
}
