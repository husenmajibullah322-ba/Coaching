import { useState, useEffect } from 'react';
import {
  X,
  Loader2,
  AlertCircle,
  Plus,
  Trash2,
  Radio,
  PlaySquare,
} from 'lucide-react';
import { SUBJECTS } from '../../lib/constants';
import { previewYouTubeId, getThumbnailPreview } from '../../lib/youtube';
import { apiRequest } from '../../lib/api';

const EMPTY_FORM = {
  batchId: '',
  title: '',
  subject: 'Mathematics',
  chapter: '',
  provider: 'youtube', // 'youtube' | 'livekit'
  type: 'recorded', // 'recorded' | 'live'
  liveStatus: 'ended',
  youtubeInput: '',
  duration: '',
  description: '',
  isPublished: true,
  resources: [],
};

export default function LectureModal({ open, lecture = null, defaultBatchId = '', onClose, onSaved }) {
  const isEditing = Boolean(lecture);
  const [batches, setBatches] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setError('');
    setFieldErrors({});

    let active = true;
    apiRequest('/batches/options')
      .then((res) => {
        if (!active) return;
        const list = res?.items || [];
        setBatches(list);
        if (!lecture) {
          setForm({
            ...EMPTY_FORM,
            batchId: defaultBatchId || list[0]?.id || '',
          });
        }
      })
      .catch(() => {});

    if (!lecture) return () => { active = false; };

    setLoadingDetail(true);
    apiRequest(`/lectures/${lecture.id}`)
      .then((res) => {
        if (!active || !res?.lecture) return;
        const l = res.lecture;
        setForm({
          batchId: l.batchId || '',
          title: l.title || '',
          subject: l.subject || 'Mathematics',
          chapter: l.chapter || '',
          provider: l.provider || 'youtube',
          type: l.type || 'recorded',
          liveStatus: l.liveStatus || 'ended',
          youtubeInput: l.youtubeVideoId || '',
          duration: l.duration || '',
          description: l.description || '',
          isPublished: Boolean(l.isPublished),
          resources: Array.isArray(l.resources) ? l.resources : [],
        });
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load details.');
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [open, lecture, defaultBatchId]);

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

  if (!open) return null;

  const isLiveKit = form.provider === 'livekit';
  const previewId = previewYouTubeId(form.youtubeInput);
  const previewThumb = getThumbnailPreview(previewId);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    if (error) setError('');
  };

  const selectMode = (mode) => {
    if (mode === 'livekit') {
      setForm((p) => ({ ...p, provider: 'livekit', type: 'live', liveStatus: 'live' }));
    } else if (mode === 'yt-live') {
      setForm((p) => ({ ...p, provider: 'youtube', type: 'live', liveStatus: 'live' }));
    } else {
      setForm((p) => ({ ...p, provider: 'youtube', type: 'recorded', liveStatus: 'ended' }));
    }
  };

  const addResource = () => {
    if (form.resources.length >= 5) return;
    setForm((prev) => ({ ...prev, resources: [...prev.resources, { title: '', url: '' }] }));
  };

  const updateResource = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      resources: prev.resources.map((r, i) => (i === idx ? { ...r, [field]: val } : r)),
    }));
  };

  const removeResource = (idx) => {
    setForm((prev) => ({ ...prev, resources: prev.resources.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    if (!form.batchId) {
      setError('Please create a batch first and select it.');
      return;
    }

    if (!isLiveKit && !form.youtubeInput.trim()) {
      setFieldErrors({ youtubeInput: 'Please paste a YouTube link or video ID.' });
      return;
    }

    const cleanResources = form.resources.filter((r) => r.title.trim() && r.url.trim());
    const payload = {
      batchId: form.batchId,
      title: form.title.trim(),
      subject: form.subject,
      chapter: form.chapter.trim(),
      provider: form.provider,
      type: form.type,
      liveStatus: form.type === 'live' ? (isEditing ? form.liveStatus : 'live') : 'ended',
      youtubeInput: form.youtubeInput.trim(),
      duration: form.duration.trim(),
      description: form.description.trim(),
      isPublished: form.isPublished,
      resources: cleanResources,
    };

    setSubmitting(true);
    try {
      const res = isEditing
        ? await apiRequest(`/lectures/${lecture.id}`, { method: 'PATCH', body: payload })
        : await apiRequest('/lectures', { method: 'POST', body: payload });
      onSaved(res?.lecture);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save lecture.');
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const activeMode = isLiveKit ? 'livekit' : form.type === 'live' ? 'yt-live' : 'recorded';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="absolute inset-0 backdrop-blur-sm"
        style={{ backgroundColor: 'rgba(15,23,42,0.65)' }}
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-2xl max-h-[92vh] rounded-2xl overflow-hidden flex flex-col ed-elevated"
        style={{ backgroundColor: 'var(--surface)' }}
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? 'Edit Lecture' : 'Add Lecture'}
      >
        <div
          className="px-5 py-4 flex items-center justify-between gap-3 shrink-0"
          style={{ backgroundColor: 'var(--surface-subtle)', borderBottom: '1px solid var(--border)' }}
        >
          <div>
            <h2 className="text-base sm:text-lg font-extrabold" style={{ color: 'var(--fg)' }}>
              {isEditing ? 'Edit Lecture' : 'Add Lecture / Go Live'}
            </h2>
            <p className="text-xs" style={{ color: 'var(--fg-muted)' }}>
              Start an instant in-app LiveKit room or link a YouTube recorded lecture.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
            style={{ border: '1px solid var(--border)', color: 'var(--fg)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loadingDetail ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm" style={{ color: 'var(--fg-muted)' }}>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading details...</span>
            </div>
          ) : (
            <form id="lecture-form" onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  className="rounded-xl px-4 py-2.5 text-xs font-medium flex items-start gap-2"
                  style={{ backgroundColor: 'var(--yt-red-soft)', border: '1px solid var(--yt-red)', color: 'var(--yt-red)' }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Mode Selector */}
              {!isEditing && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => selectMode('livekit')}
                    className="p-3 rounded-xl text-left cursor-pointer flex items-center gap-2.5"
                    style={{
                      backgroundColor: activeMode === 'livekit' ? 'var(--yt-red-soft)' : 'var(--surface-subtle)',
                      border: `1.5px solid ${activeMode === 'livekit' ? 'var(--yt-red)' : 'var(--border)'}`,
                    }}
                  >
                    <Radio className="w-5 h-5 shrink-0" style={{ color: 'var(--yt-red)' }} />
                    <div className="leading-tight">
                      <div className="text-xs font-extrabold" style={{ color: 'var(--fg)' }}>
                        Go Live In-App (LiveKit)
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                        Camera, screen share &amp; instant chat — no YT Studio
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectMode('recorded')}
                    className="p-3 rounded-xl text-left cursor-pointer flex items-center gap-2.5"
                    style={{
                      backgroundColor: activeMode === 'recorded' ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                      border: `1.5px solid ${activeMode === 'recorded' ? 'var(--primary)' : 'var(--border)'}`,
                    }}
                  >
                    <PlaySquare className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
                    <div className="leading-tight">
                      <div className="text-xs font-extrabold" style={{ color: 'var(--fg)' }}>
                        Recorded Video (YouTube)
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
                        Paste unlisted YouTube link · ₹0 forever
                      </div>
                    </div>
                  </button>
                </div>
              )}

              <div>
                <label htmlFor="lec-batch" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Batch *
                </label>
                {batches.length === 0 ? (
                  <p className="text-xs p-3 rounded-xl" style={{ backgroundColor: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }}>
                    No batches yet. Create a batch on the Batches page first.
                  </p>
                ) : (
                  <select
                    id="lec-batch"
                    name="batchId"
                    required
                    value={form.batchId}
                    onChange={handleChange}
                    className="w-full h-10 px-3 rounded-xl text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                  >
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}{b.isActive ? '' : ' (Inactive)'}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label htmlFor="lec-title" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Title *
                </label>
                <input
                  id="lec-title"
                  name="title"
                  type="text"
                  required
                  value={form.title}
                  onChange={handleChange}
                  placeholder={isLiveKit ? 'e.g. Live Maths Doubt Class' : 'e.g. Number System — Chapter 1'}
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--fg)',
                    border: `1px solid ${fieldErrors.title ? 'var(--yt-red)' : 'var(--border-strong)'}`,
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="lec-subject" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                    Subject *
                  </label>
                  <select
                    id="lec-subject"
                    name="subject"
                    value={form.subject}
                    onChange={handleChange}
                    className="w-full h-10 px-3 rounded-xl text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="lec-chapter" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                    Chapter
                  </label>
                  <input
                    id="lec-chapter"
                    name="chapter"
                    type="text"
                    value={form.chapter}
                    onChange={handleChange}
                    placeholder="e.g. Chapter 1"
                    className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                  />
                </div>
                <div>
                  <label htmlFor="lec-duration" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                    Duration
                  </label>
                  <input
                    id="lec-duration"
                    name="duration"
                    type="text"
                    value={form.duration}
                    onChange={handleChange}
                    placeholder="e.g. 45:00"
                    className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                    style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="lec-yt" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  {isLiveKit ? 'Replay YouTube Link (optional — attach after ending)' : 'YouTube Link or Video ID *'}
                </label>
                <input
                  id="lec-yt"
                  name="youtubeInput"
                  type="text"
                  required={!isLiveKit}
                  value={form.youtubeInput}
                  onChange={handleChange}
                  placeholder="https://www.youtube.com/watch?v=... or 11-char ID"
                  className="w-full h-10 px-3.5 rounded-xl text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--fg)',
                    border: `1px solid ${fieldErrors.youtubeInput ? 'var(--yt-red)' : 'var(--border-strong)'}`,
                  }}
                />
                {previewThumb && (
                  <div
                    className="mt-2.5 flex items-center gap-3 p-2 rounded-xl"
                    style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
                  >
                    <img src={previewThumb} alt="Thumbnail preview" className="w-24 aspect-video rounded-lg object-cover shrink-0" />
                    <div className="min-w-0 text-xs">
                      <div className="font-bold" style={{ color: 'var(--accent-emerald)' }}>Thumbnail detected</div>
                      <div className="truncate" style={{ color: 'var(--fg-muted)' }}>ID: {previewId}</div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="lec-desc" className="block text-xs font-semibold mb-1" style={{ color: 'var(--fg)' }}>
                  Notes / Description
                </label>
                <textarea
                  id="lec-desc"
                  name="description"
                  rows={2}
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Key topics covered..."
                  className="w-full p-3 rounded-xl text-sm focus:outline-none resize-none"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold" style={{ color: 'var(--fg)' }}>
                    Resource Links (optional)
                  </span>
                  {form.resources.length < 5 && (
                    <button
                      type="button"
                      onClick={addResource}
                      className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
                      style={{ color: 'var(--primary)' }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Link</span>
                    </button>
                  )}
                </div>
                {form.resources.map((res, idx) => (
                  <div key={idx} className="flex items-center gap-2 mb-2">
                    <input
                      type="text"
                      value={res.title}
                      onChange={(e) => updateResource(idx, 'title', e.target.value)}
                      placeholder="Label"
                      className="flex-1 h-9 px-3 rounded-lg text-xs focus:outline-none"
                      style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                    />
                    <input
                      type="url"
                      value={res.url}
                      onChange={(e) => updateResource(idx, 'url', e.target.value)}
                      placeholder="https://..."
                      className="flex-[1.4] h-9 px-3 rounded-lg text-xs focus:outline-none"
                      style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)', border: '1px solid var(--border-strong)' }}
                    />
                    <button
                      type="button"
                      onClick={() => removeResource(idx)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                      style={{ color: 'var(--yt-red)', backgroundColor: 'var(--yt-red-soft)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: 'var(--fg-secondary)' }}>
                <input
                  type="checkbox"
                  name="isPublished"
                  checked={form.isPublished}
                  onChange={handleChange}
                  className="w-4 h-4 rounded accent-indigo-600"
                />
                <span>Publish immediately (visible to enrolled students)</span>
              </label>
            </form>
          )}
        </div>

        {!loadingDetail && (
          <div
            className="px-5 py-3.5 flex items-center justify-end gap-2.5 shrink-0"
            style={{ backgroundColor: 'var(--surface-subtle)', borderTop: '1px solid var(--border)' }}
          >
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-xs font-semibold ed-btn-secondary cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              form="lecture-form"
              disabled={submitting || batches.length === 0}
              className="px-5 py-2 rounded-lg text-xs font-bold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isEditing ? 'Save Changes' : isLiveKit ? 'Start Live Room' : 'Save Lecture'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
