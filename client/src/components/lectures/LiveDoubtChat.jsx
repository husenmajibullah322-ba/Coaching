import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Pin, Trash2, MessageSquare, Loader2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';

// Saved Q&A / Doubts backed by MongoDB — zero polling!
// During LiveKit live classes, instant realtime chat runs inside LiveKit's built-in data channel.
export default function LiveDoubtChat({ lectureId, isStaffOwner }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listEndRef = useRef(null);

  const loadDoubts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/doubts/${lectureId}`);
      setMessages(res?.items || []);
    } catch {
      // Quiet fail
    } finally {
      setLoading(false);
    }
  }, [lectureId]);

  useEffect(() => {
    loadDoubts();
  }, [loadDoubts]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setSending(true);
    setError('');
    try {
      const res = await apiRequest(`/doubts/${lectureId}`, {
        method: 'POST',
        body: { message: text },
      });
      if (res?.item) {
        setMessages((prev) => [...prev, res.item]);
      }
      setInput('');
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } catch (err) {
      setError(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const handlePin = async (msgId) => {
    try {
      const res = await apiRequest(`/doubts/${msgId}/pin`, { method: 'PATCH' });
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, isPinned: Boolean(res?.isPinned) } : m))
      );
    } catch {
      // ignore
    }
  };

  const handleDelete = async (msgId) => {
    try {
      await apiRequest(`/doubts/${msgId}`, { method: 'DELETE' });
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
    } catch {
      // ignore
    }
  };

  const pinned = messages.filter((m) => m.isPinned);

  return (
    <div
      className="rounded-2xl overflow-hidden flex flex-col h-[420px]"
      style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
    >
      <div
        className="px-4 py-3 flex items-center justify-between gap-2 shrink-0"
        style={{ backgroundColor: 'var(--surface-subtle)', borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4" style={{ color: 'var(--primary)' }} />
          <h3 className="text-sm font-extrabold" style={{ color: 'var(--fg)' }}>
            Doubts &amp; Q&amp;A
          </h3>
        </div>
        <span className="text-[11px] font-medium" style={{ color: 'var(--fg-muted)' }}>
          {messages.length}
        </span>
      </div>

      {pinned.length > 0 && (
        <div
          className="px-3.5 py-2 space-y-1 shrink-0"
          style={{ backgroundColor: 'var(--accent-amber-soft)', borderBottom: '1px solid var(--border)' }}
        >
          {pinned.slice(0, 2).map((p) => (
            <div key={`pin-${p.id}`} className="flex items-start gap-1.5 text-[11px]">
              <Pin className="w-3 h-3 shrink-0 mt-0.5" style={{ color: 'var(--accent-amber)' }} />
              <div className="min-w-0">
                <strong style={{ color: 'var(--fg)' }}>{p.userName}:</strong>{' '}
                <span style={{ color: 'var(--fg-secondary)' }}>{p.message}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {loading ? (
          <div className="h-full flex items-center justify-center gap-2 text-xs" style={{ color: 'var(--fg-muted)' }}>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading doubts...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <MessageSquare className="w-7 h-7 mb-2 opacity-35" style={{ color: 'var(--fg-muted)' }} />
            <p className="text-xs font-semibold" style={{ color: 'var(--fg)' }}>
              No doubts yet
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
              Have a question on this lecture? Post it below!
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isTeacherMsg = m.userRole === 'teacher' || m.userRole === 'admin';
            return (
              <div
                key={m.id}
                className="rounded-xl px-3 py-2 text-xs group"
                style={{
                  backgroundColor: isTeacherMsg ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                  border: `1px solid ${isTeacherMsg ? 'var(--primary-border)' : 'var(--border)'}`,
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold truncate" style={{ color: 'var(--fg)' }}>
                      {m.userName}
                    </span>
                    {isTeacherMsg && (
                      <span
                        className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase shrink-0"
                        style={{ backgroundColor: 'var(--primary)', color: '#ffffff' }}
                      >
                        {m.userRole}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                    {isStaffOwner && (
                      <button
                        type="button"
                        onClick={() => handlePin(m.id)}
                        title={m.isPinned ? 'Unpin' : 'Pin doubt'}
                        className="p-0.5 cursor-pointer"
                        style={{ color: 'var(--accent-amber)' }}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                    )}
                    {m.canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        title="Delete message"
                        className="p-0.5 cursor-pointer"
                        style={{ color: 'var(--yt-red)' }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="leading-relaxed break-words" style={{ color: 'var(--fg-secondary)' }}>
                  {m.message}
                </p>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="p-3 shrink-0 space-y-1.5"
        style={{ backgroundColor: 'var(--surface-subtle)', borderTop: '1px solid var(--border)' }}
      >
        {error && (
          <p className="text-[11px] font-medium" style={{ color: 'var(--yt-red)' }}>
            {error}
          </p>
        )}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={500}
            placeholder="Ask a doubt..."
            aria-label="Ask a doubt"
            className="flex-1 h-9 px-3 rounded-lg text-xs focus:outline-none"
            style={{
              backgroundColor: 'var(--surface)',
              color: 'var(--fg)',
              border: '1px solid var(--border-strong)',
            }}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send doubt"
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ed-btn-primary cursor-pointer disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </button>
        </div>
      </form>
    </div>
  );
}
