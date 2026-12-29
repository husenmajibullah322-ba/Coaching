import { useState, useEffect, useCallback } from 'react';
import { X, Search, UserPlus, Trash2, Loader2, Crown, Users, AlertCircle } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { apiRequest } from '../../lib/api';

export default function ManageBatchTeachersModal({ open, batch, onClose, onChanged }) {
  const [headTeacher, setHeadTeacher] = useState(null);
  const [coTeachers, setCoTeachers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const debouncedQuery = useDebounce(searchInput, 300);
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const loadTeachers = useCallback(async () => {
    if (!batch?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/batches/${batch.id}/teachers`);
      setHeadTeacher(res?.headTeacher || null);
      setCoTeachers(res?.coTeachers || []);
    } catch (err) {
      setError(err.message || 'Could not load batch teachers.');
    } finally {
      setLoading(false);
    }
  }, [batch?.id]);

  useEffect(() => {
    if (!open || !batch?.id) return;
    setSearchInput('');
    setSearchResults([]);
    loadTeachers();
  }, [open, batch?.id, loadTeachers]);

  useEffect(() => {
    if (!open || !batch?.id) return undefined;
    let active = true;
    setSearching(true);
    const qs = debouncedQuery.trim() ? `?q=${encodeURIComponent(debouncedQuery.trim())}` : '';
    apiRequest(`/batches/${batch.id}/teachers/search${qs}`)
      .then((res) => {
        if (active) setSearchResults(res?.items || []);
      })
      .catch(() => {
        if (active) setSearchResults([]);
      })
      .finally(() => {
        if (active) setSearching(false);
      });
    return () => {
      active = false;
    };
  }, [open, batch?.id, debouncedQuery, coTeachers.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || !batch) return null;

  const handleAdd = async (teacher) => {
    setBusyId(teacher.id);
    setError('');
    try {
      const res = await apiRequest(`/batches/${batch.id}/teachers`, {
        method: 'POST',
        body: { teacherId: teacher.id },
      });
      if (res?.teacher) {
        setCoTeachers((prev) => [...prev, res.teacher]);
        onChanged?.();
      }
    } catch (err) {
      setError(err.message || 'Could not add teacher.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (teacher) => {
    setBusyId(teacher.id);
    setError('');
    try {
      await apiRequest(`/batches/${batch.id}/teachers/${teacher.id}`, {
        method: 'DELETE',
      });
      setCoTeachers((prev) => prev.filter((t) => t.id !== teacher.id));
      onChanged?.();
    } catch (err) {
      setError(err.message || 'Could not remove teacher.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 backdrop-blur-sm"
        style={{ backgroundColor: 'rgba(15,23,42,0.6)' }}
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-lg max-h-[88vh] rounded-2xl overflow-hidden flex flex-col ed-elevated"
        style={{ backgroundColor: 'var(--surface)' }}
        role="dialog"
        aria-modal="true"
        aria-label="Manage Batch Teachers"
      >
        <div
          className="px-5 py-4 flex items-center justify-between gap-3 shrink-0"
          style={{ backgroundColor: 'var(--surface-subtle)', borderBottom: '1px solid var(--border)' }}
        >
          <div className="min-w-0">
            <h2 className="text-base font-extrabold truncate" style={{ color: 'var(--fg)' }}>
              Batch Teachers
            </h2>
            <p className="text-xs truncate" style={{ color: 'var(--fg-muted)' }}>
              {batch.name} · Co-teachers can upload &amp; manage their own videos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
            style={{ border: '1px solid var(--border)', color: 'var(--fg)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div
              className="rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center gap-2"
              style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Add Co-Teacher Search */}
          <div>
            <label
              htmlFor="batch-teacher-search"
              className="block text-xs font-bold mb-1.5"
              style={{ color: 'var(--fg)' }}
            >
              Add Co-Teacher
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--fg-muted)' }}
              />
              <input
                id="batch-teacher-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search teachers by name or email..."
                className="w-full h-10 pl-9 pr-3 rounded-xl text-sm focus:outline-none"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  color: 'var(--fg)',
                  border: '1px solid var(--border-strong)',
                }}
              />
            </div>

            <div className="mt-2.5 space-y-1.5">
              {searching ? (
                <div className="text-xs py-2 flex items-center gap-2" style={{ color: 'var(--fg-muted)' }}>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Searching...</span>
                </div>
              ) : searchResults.length === 0 ? (
                <p className="text-xs py-2" style={{ color: 'var(--fg-muted)' }}>
                  {searchInput.trim()
                    ? 'No matching available teachers found.'
                    : 'No other active teacher accounts available to add.'}
                </p>
              ) : (
                searchResults.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl"
                    style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate" style={{ color: 'var(--fg)' }}>
                        {t.name}
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--fg-muted)' }}>
                        {t.email}{t.subjectSpecialty ? ` · ${t.subjectSpecialty}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => handleAdd(t)}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-bold ed-btn-primary inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      {busyId === t.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <UserPlus className="w-3 h-3" />
                      )}
                      <span>Add</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Current Batch Faculty */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Users className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
              <span className="text-xs font-bold" style={{ color: 'var(--fg)' }}>
                Current Teachers ({(headTeacher ? 1 : 0) + coTeachers.length})
              </span>
            </div>

            {loading ? (
              <div className="py-4 text-xs flex items-center gap-2" style={{ color: 'var(--fg-muted)' }}>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading faculty...</span>
              </div>
            ) : (
              <div className="space-y-2">
                {headTeacher && (
                  <div
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl"
                    style={{ backgroundColor: 'var(--accent-amber-soft)', border: '1px solid var(--border)' }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate" style={{ color: 'var(--fg)' }}>
                          {headTeacher.name}
                        </span>
                        <span
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                          style={{ backgroundColor: 'var(--accent-amber)', color: '#ffffff' }}
                        >
                          <Crown className="w-2.5 h-2.5" />
                          Head
                        </span>
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--fg-secondary)' }}>
                        {headTeacher.email}
                      </div>
                    </div>
                  </div>
                )}

                {coTeachers.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl"
                    style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate" style={{ color: 'var(--fg)' }}>
                          {t.name}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                          style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                        >
                          Co-Teacher
                        </span>
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--fg-muted)' }}>
                        {t.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => handleRemove(t)}
                      aria-label={`Remove ${t.name}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: 'var(--yt-red-soft)', color: 'var(--yt-red)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
