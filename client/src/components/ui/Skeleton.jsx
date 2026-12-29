export function SkeletonBox({ className = '', style = {} }) {
  return (
    <div
      className={`animate-pulse rounded-lg ${className}`}
      style={{ backgroundColor: 'var(--surface-strong)', ...style }}
      aria-hidden="true"
    />
  );
}

export function KpiSkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl p-5"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <SkeletonBox className="h-3.5 w-20" />
            <SkeletonBox className="h-9 w-9 rounded-xl" />
          </div>
          <SkeletonBox className="h-7 w-14 mb-2" />
          <SkeletonBox className="h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

export function LectureCardSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl overflow-hidden"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <SkeletonBox className="aspect-video w-full rounded-none" />
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <SkeletonBox className="h-5 w-20 rounded-full" />
              <SkeletonBox className="h-4 w-14 rounded-full" />
            </div>
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LectureListSkeleton({ count = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3.5 p-3 rounded-xl"
          style={{ backgroundColor: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
        >
          <SkeletonBox className="w-24 h-14 rounded-lg shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <SkeletonBox className="h-3.5 w-3/4" />
            <SkeletonBox className="h-3 w-1/3" />
          </div>
          <SkeletonBox className="w-16 h-7 rounded-lg shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeletonRows({ rows = 6, cols = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} style={{ borderBottom: '1px solid var(--border)' }}>
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-3.5">
              <SkeletonBox className={`h-4 ${c === 0 ? 'w-36' : 'w-20'}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function WatchPageSkeleton() {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="xl:col-span-8 space-y-4">
        <SkeletonBox className="aspect-video w-full rounded-2xl" />
        <div
          className="rounded-2xl p-5 space-y-3"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <SkeletonBox className="h-5 w-24 rounded-full" />
          <SkeletonBox className="h-7 w-3/4" />
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-2/3" />
        </div>
      </div>
      <div className="xl:col-span-4">
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <SkeletonBox className="h-5 w-28" />
          <LectureListSkeleton count={4} />
        </div>
      </div>
    </div>
  );
}
