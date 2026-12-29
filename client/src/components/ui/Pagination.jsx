import { ChevronLeft, ChevronRight } from 'lucide-react';

function buildPageNumbers(current, total) {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = new Set([1, total, current, current - 1, current + 1]);
  return [...pages]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b)
    .reduce((acc, p, idx, arr) => {
      if (idx > 0 && p - arr[idx - 1] > 1) {
        acc.push('...');
      }
      acc.push(p);
      return acc;
    }, []);
}

export default function Pagination({ pagination, onPageChange, loading = false }) {
  if (!pagination || pagination.totalItems === 0) return null;

  const { page, limit, totalItems, totalPages, hasPrev, hasNext } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(totalItems, page * limit);
  const pages = buildPageNumbers(page, totalPages);

  return (
    <div
      className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 mt-5"
      style={{ borderTop: '1px solid var(--border)' }}
    >
      <p className="text-xs font-medium" style={{ color: 'var(--fg-muted)' }}>
        Showing <strong style={{ color: 'var(--fg)' }}>{start}–{end}</strong> of{' '}
        <strong style={{ color: 'var(--fg)' }}>{totalItems}</strong>
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!hasPrev || loading}
            onClick={() => onPageChange(page - 1)}
            className="h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ed-btn-secondary disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          {pages.map((entry, idx) =>
            entry === '...' ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1.5 text-xs font-semibold"
                style={{ color: 'var(--fg-muted)' }}
              >
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                disabled={loading}
                onClick={() => onPageChange(entry)}
                aria-current={entry === page ? 'page' : undefined}
                className="w-9 h-9 rounded-lg text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
                style={{
                  backgroundColor: entry === page ? 'var(--primary)' : 'var(--surface)',
                  color: entry === page ? '#ffffff' : 'var(--fg-secondary)',
                  border: `1px solid ${entry === page ? 'var(--primary)' : 'var(--border)'}`,
                }}
              >
                {entry}
              </button>
            )
          )}

          <button
            type="button"
            disabled={!hasNext || loading}
            onClick={() => onPageChange(page + 1)}
            className="h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ed-btn-secondary disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
