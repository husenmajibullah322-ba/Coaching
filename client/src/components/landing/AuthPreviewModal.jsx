import { useEffect } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { INSTITUTE } from '../../data/landingData';

export default function AuthPreviewModal({ mode, onClose }) {
  useEffect(() => {
    if (!mode) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [mode, onClose]);

  if (!mode) return null;

  const isSignIn = mode === 'signin';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0"
        style={{ backgroundColor: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(2px)' }}
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-md rounded-2xl p-6 sm:p-7 ed-elevated"
        style={{ backgroundColor: 'var(--surface)' }}
        role="dialog"
        aria-modal="true"
        aria-label={isSignIn ? 'Sign In preview' : 'Student Sign Up preview'}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span
              className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-3"
              style={{
                backgroundColor: 'var(--primary-soft)',
                color: 'var(--primary)',
              }}
            >
              Phase 1 · Landing Page
            </span>
            <h3 className="text-xl font-bold tracking-tight" style={{ color: 'var(--fg)' }}>
              {isSignIn ? 'Login' : 'Student Registration'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer"
            style={{ border: '1px solid var(--border)', color: 'var(--fg)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--fg-secondary)' }}>
          {isSignIn
            ? `Authentication for Students, Teachers, and Admin — along with Forgot Password reset — will be wired in Phase 2 for ${INSTITUTE.name}.`
            : `Student self-registration will be built in Phase 2. Teacher accounts are created directly by the ${INSTITUTE.name} Admin.`}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold ed-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Got it</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
