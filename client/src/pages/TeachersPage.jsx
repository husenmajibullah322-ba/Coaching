import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  KeyRound,
  Trash2,
  Power,
  X,
  Loader2,
  AlertCircle,
  Users,
  Youtube,
  Unlink,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import Pagination from '../components/ui/Pagination';
import { TableSkeletonRows } from '../components/ui/Skeleton';
import { useDebounce } from '../hooks/useDebounce';
import { apiRequest } from '../lib/api';

const PAGE_LIMIT = 10;

export default function TeachersPage() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add Teacher modal state
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', subjectSpecialty: '' });
  const [addError, setAddError] = useState('');
  const [adding, setAdding] = useState(false);

  // Reset Password modal state
  const [pwTeacher, setPwTeacher] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
      });
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (status !== 'all') qs.set('status', status);

      const res = await apiRequest(`/admin/teachers?${qs.toString()}`);
      setItems(res?.items || []);
      setPagination(res?.pagination || null);
    } catch (err) {
      setError(err.message || 'Could not load teachers.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status]);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  const handleAddTeacher = async (e) => {
    e.preventDefault();
    setAddError('');
    if (addForm.password.length < 6) {
      setAddError('Password must be at least 6 characters.');
      return;
    }
    setAdding(true);
    try {
      await apiRequest('/admin/teachers', {
        method: 'POST',
        body: {
          name: addForm.name.trim(),
          email: addForm.email.trim(),
          password: addForm.password,
          subjectSpecialty: addForm.subjectSpecialty.trim(),
        },
      });
      setAddForm({ name: '', email: '', password: '', subjectSpecialty: '' });
      setAddOpen(false);
      setPage(1);
      loadTeachers();
    } catch (err) {
      setAddError(err.message || 'Could not create teacher.');
    } finally {
      setAdding(false);
    }
  };

  const handleToggleActive = async (teacher) => {
    try {
      await apiRequest(`/admin/teachers/${teacher.id}`, {
        method: 'PATCH',
        body: { isActive: !teacher.isActive },
      });
      loadTeachers();
    } catch (err) {
      setError(err.message || 'Could not update teacher status.');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (newPassword.length < 6) {
      setPwError('Password must be at least 6 characters.');
      return;
    }
    setPwSaving(true);
    try {
      await apiRequest(`/admin/teachers/${pwTeacher.id}/password`, {
        method: 'PATCH',
        body: { password: newPassword },
      });
      setPwTeacher(null);
      setNewPassword('');
    } catch (err) {
      setPwError(err.message || 'Could not reset password.');
    } finally {
      setPwSaving(false);
    }
  };

  const handleDisconnectTeacherYouTube = async (teacher) => {
    const ok = window.confirm(`Disconnect YouTube channel for "${teacher.name}"?`);
    if (!ok) return;
    try {
      await apiRequest(`/youtube/admin/teachers/${teacher.id}`, { method: 'DELETE' });
      loadTeachers();
    } catch (err) {
      setError(err.message || 'Could not disconnect YouTube channel.');
    }
  };

  const handleDelete = async (teacher) => {
    const ok = window.confirm(`Remove teacher "${teacher.name}"?`);
    if (!ok) return;
    try {
      await apiRequest(`/admin/teachers/${teacher.id}`, { method: 'DELETE' });
      loadTeachers();
    } catch (err) {
      setError(err.message || 'Could not remove teacher.');
    }
  };

  return (
    <DashboardLayout
      title="Teachers"
      subtitle="Create and manage faculty accounts for JNV MISSIONS."
      actions={
        <button
          type="button"
          onClick={() => {
            setAddError('');
            setAddOpen(true);
          }}
          className="px-3.5 py-2 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Teacher</span>
        </button>
      }
    >
      {/* Toolbar */}
      <div
        className="rounded-2xl p-4 mb-5 flex flex-col sm:flex-row sm:items-center gap-3"
        style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--fg-muted)' }}
          />
          <input
            id="teachers-search"
            name="search"
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, or subject..."
            aria-label="Search teachers"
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
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'inactive', label: 'Inactive' },
          ].map((tab) => {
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

      {error && (
        <div
          className="mb-4 rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2"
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

      {/* Paginated Table */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  color: 'var(--fg-muted)',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <th className="px-4 py-3.5">Teacher</th>
                <th className="px-4 py-3.5">Subject</th>
                <th className="px-4 py-3.5">Lectures</th>
                <th className="px-4 py-3.5">YouTube</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeletonRows rows={6} cols={6} />
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" style={{ color: 'var(--fg-muted)' }} />
                    <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>
                      No teachers found
                    </p>
                    <p className="text-xs mt-1" style={{ color: 'var(--fg-muted)' }}>
                      {debouncedSearch || status !== 'all'
                        ? 'Try clearing your search or status filter.'
                        : 'Click "Add Teacher" to create your first faculty account.'}
                    </p>
                  </td>
                </tr>
              ) : (
                items.map((t) => (
                  <tr
                    key={t.id}
                    className="text-sm"
                    style={{ borderBottom: '1px solid var(--border)' }}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-sm" style={{ color: 'var(--fg)' }}>
                        {t.name}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                        {t.email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs" style={{ color: 'var(--fg-secondary)' }}>
                      {t.subjectSpecialty || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-bold" style={{ color: 'var(--fg)' }}>
                      {t.lectureCount}
                    </td>
                    <td className="px-4 py-3.5">
                      {t.youtube?.connected ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            title={t.youtube.channelTitle || 'Own YouTube channel'}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold max-w-[140px] truncate"
                            style={{
                              backgroundColor: 'var(--yt-red-soft)',
                              color: 'var(--yt-red)',
                            }}
                          >
                            <Youtube className="w-3 h-3 shrink-0" />
                            <span className="truncate">{t.youtube.channelTitle || 'Own'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDisconnectTeacherYouTube(t)}
                            title="Disconnect teacher's YouTube channel"
                            className="w-6 h-6 rounded-md flex items-center justify-center cursor-pointer"
                            style={{
                              backgroundColor: 'var(--surface-muted)',
                              color: 'var(--fg-muted)',
                            }}
                          >
                            <Unlink className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{
                            backgroundColor: 'var(--surface-muted)',
                            color: 'var(--fg-muted)',
                          }}
                        >
                          Institute
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                        style={{
                          backgroundColor: t.isActive
                            ? 'var(--accent-emerald-soft)'
                            : 'var(--yt-red-soft)',
                          color: t.isActive ? 'var(--accent-emerald)' : 'var(--yt-red)',
                        }}
                      >
                        {t.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPwTeacher(t);
                            setNewPassword('');
                            setPwError('');
                          }}
                          title="Reset password"
                          className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: 'var(--primary-soft)',
                            color: 'var(--primary)',
                          }}
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(t)}
                          title={t.isActive ? 'Deactivate' : 'Activate'}
                          className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: t.isActive
                              ? 'var(--accent-amber-soft)'
                              : 'var(--accent-emerald-soft)',
                            color: t.isActive ? 'var(--accent-amber)' : 'var(--accent-emerald)',
                          }}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(t)}
                          title="Remove teacher"
                          className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: 'var(--yt-red-soft)',
                            color: 'var(--yt-red)',
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 pb-4">
          <Pagination pagination={pagination} onPageChange={setPage} loading={loading} />
        </div>
      </div>

      {/* Add Teacher Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 backdrop-blur-sm"
            style={{ backgroundColor: 'rgba(15,23,42,0.6)' }}
            onClick={() => setAddOpen(false)}
          />
          <div
            className="relative w-full max-w-md rounded-2xl overflow-hidden ed-elevated"
            style={{ backgroundColor: 'var(--surface)' }}
            role="dialog"
            aria-modal="true"
            aria-label="Add Teacher"
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface-subtle)' }}
            >
              <h2 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
                Add Teacher Account
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                style={{ border: '1px solid var(--border)', color: 'var(--fg)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddTeacher} className="p-5 space-y-3.5">
              {addError && (
                <div
                  className="rounded-xl px-3.5 py-2 text-xs font-medium flex items-center gap-2"
                  style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={addForm.name}
                  onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Rajesh Sir"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={addForm.email}
                  onChange={(e) => setAddForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="teacher@jnvmissions.com"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Subject (optional)
                </label>
                <input
                  type="text"
                  value={addForm.subjectSpecialty}
                  onChange={(e) => setAddForm((p) => ({ ...p, subjectSpecialty: e.target.value }))}
                  placeholder="e.g. Mathematics & Reasoning"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Password * (min 6 characters)
                </label>
                <input
                  type="text"
                  required
                  value={addForm.password}
                  onChange={(e) => setAddForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Initial login password"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold ed-btn-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-5 py-2 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {adding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Create Teacher</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Teacher Password Modal */}
      {pwTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 backdrop-blur-sm"
            style={{ backgroundColor: 'rgba(15,23,42,0.6)' }}
            onClick={() => setPwTeacher(null)}
          />
          <div
            className="relative w-full max-w-sm rounded-2xl overflow-hidden ed-elevated"
            style={{ backgroundColor: 'var(--surface)' }}
            role="dialog"
            aria-modal="true"
            aria-label="Reset Teacher Password"
          >
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface-subtle)' }}
            >
              <h2 className="text-base font-extrabold" style={{ color: 'var(--fg)' }}>
                Reset Password
              </h2>
              <button
                type="button"
                onClick={() => setPwTeacher(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                style={{ border: '1px solid var(--border)', color: 'var(--fg)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-5 space-y-3.5">
              <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
                Set a new password for <strong style={{ color: 'var(--fg)' }}>{pwTeacher.name}</strong>.
              </p>
              {pwError && (
                <div
                  className="rounded-xl px-3 py-2 text-xs font-medium"
                  style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
                >
                  {pwError}
                </div>
              )}
              <input
                type="text"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 characters)"
                className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPwTeacher(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold ed-btn-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="px-5 py-2 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {pwSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
