import { useState, useEffect } from 'react';
import { Play, ExternalLink, X, Youtube, ChevronLeft, ChevronRight, Clock, Eye } from 'lucide-react';
import { FEATURED_LECTURES, INSTITUTE } from '../../data/landingData';

const SUBJECT_BADGE_STYLE = {
  EVS: { bg: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' },
  Maths: { bg: 'var(--primary-soft)', color: 'var(--primary)' },
  'MCQ Practice': { bg: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' },
  'Exam Guide': { bg: 'var(--accent-sky-soft)', color: 'var(--accent-sky)' },
  'Sainik School': { bg: 'var(--accent-violet-soft)', color: 'var(--accent-violet)' },
  Overview: { bg: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' },
};

export default function FreeLecturesSection() {
  const [activeVideo, setActiveVideo] = useState(null);

  const activeIndex = activeVideo
    ? FEATURED_LECTURES.findIndex((v) => v.id === activeVideo.id)
    : -1;

  const goPrev = () => {
    if (activeIndex < 0) return;
    const prevIdx = (activeIndex - 1 + FEATURED_LECTURES.length) % FEATURED_LECTURES.length;
    setActiveVideo(FEATURED_LECTURES[prevIdx]);
  };

  const goNext = () => {
    if (activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % FEATURED_LECTURES.length;
    setActiveVideo(FEATURED_LECTURES[nextIdx]);
  };

  useEffect(() => {
    if (!activeVideo) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setActiveVideo(null);
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  });

  const activeBadge = activeVideo
    ? SUBJECT_BADGE_STYLE[activeVideo.subject] || {
        bg: 'var(--primary-soft)',
        color: 'var(--primary)',
      }
    : null;

  return (
    <section
      id="lectures"
      className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
      style={{
        borderTop: '1px solid var(--border)',
        backgroundColor: 'var(--surface-subtle)',
      }}
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3"
              style={{
                backgroundColor: 'var(--yt-red-soft)',
                color: 'var(--yt-red)',
              }}
            >
              <Youtube className="w-3.5 h-3.5" />
              <span>Real Free Lectures</span>
            </span>
            <h2
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em]"
              style={{ color: 'var(--fg)' }}
            >
              Free Classes from {INSTITUTE.handle}
            </h2>
            <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--fg-muted)' }}>
              Watch real full-color Class 6 Navodaya &amp; Sainik School lectures uploaded on our
              YouTube channel.
            </p>
          </div>
          <a
            href={`${INSTITUTE.youtubeUrl}/videos`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold ed-btn-secondary self-start sm:self-auto shrink-0"
          >
            <span>View All Videos</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Full-Color YouTube Video Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {FEATURED_LECTURES.map((video) => {
            const badge = SUBJECT_BADGE_STYLE[video.subject] || {
              bg: 'var(--primary-soft)',
              color: 'var(--primary)',
            };
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => setActiveVideo(video)}
                className="ed-card overflow-hidden flex flex-col text-left cursor-pointer group"
              >
                <div
                  className="relative aspect-video w-full overflow-hidden"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 flex items-center justify-center transition-colors duration-200"
                    style={{ backgroundColor: 'rgba(0,0,0,0.12)' }}
                  >
                    <span
                      className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110"
                      style={{
                        backgroundColor: 'rgba(220, 38, 38, 0.92)',
                        color: '#ffffff',
                      }}
                    >
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </div>
                  <span
                    className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'rgba(0,0,0,0.82)',
                      color: '#ffffff',
                    }}
                  >
                    {video.duration}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                        style={{
                          backgroundColor: badge.bg,
                          color: badge.color,
                        }}
                      >
                        {video.subject}
                      </span>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--fg-muted)' }}>
                        {video.views}
                      </span>
                    </div>
                    <h3
                      className="text-sm font-bold leading-snug line-clamp-2 text-balance"
                      style={{ color: 'var(--fg)' }}
                    >
                      {video.title}
                    </h3>
                  </div>
                  <span className="text-xs font-bold" style={{ color: 'var(--link-accent)' }}>
                    Watch lecture →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Large Theater-Style Video Player Modal */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div
            className="absolute inset-0 backdrop-blur-md"
            style={{ backgroundColor: 'rgba(6, 10, 22, 0.84)' }}
            onClick={() => setActiveVideo(null)}
          />
          <div
            className="relative w-full max-w-[1120px] max-h-[calc(100vh-1.5rem)] sm:max-h-[calc(100vh-3rem)] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border-strong)',
            }}
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.title}
          >
            {/* Polished Topbar */}
            <div
              className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 sm:py-4 shrink-0"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                    style={{
                      backgroundColor: activeBadge.bg,
                      color: activeBadge.color,
                    }}
                  >
                    {activeVideo.subject}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    <Clock className="w-3 h-3" />
                    <span>{activeVideo.duration}</span>
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    <Eye className="w-3 h-3" />
                    <span>{activeVideo.views}</span>
                  </span>
                  <span
                    className="hidden sm:inline text-[11px] font-medium"
                    style={{ color: 'var(--fg-muted)' }}
                  >
                    · Lecture {activeIndex + 1} of {FEATURED_LECTURES.length}
                  </span>
                </div>
                <h3
                  className="text-sm sm:text-base lg:text-lg font-bold leading-snug truncate"
                  style={{ color: 'var(--fg)' }}
                >
                  {activeVideo.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeVideo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: 'var(--yt-red-soft)',
                    color: 'var(--yt-red)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <Youtube className="w-4 h-4" />
                  <span>Open on YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  aria-label="Close video player"
                  className="w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors hover:opacity-80"
                  style={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--fg)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Large Responsive 16:9 YouTube Player */}
            <div className="w-full bg-black flex items-center justify-center overflow-hidden">
              <div className="w-full aspect-video max-w-[calc((100vh-12rem)*16/9)] mx-auto">
                <iframe
                  key={activeVideo.id}
                  src={`https://www.youtube.com/embed/${activeVideo.id}?rel=0&autoplay=1`}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            </div>

            {/* Clean Bottom Controls Bar */}
            <div
              className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 shrink-0"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                borderTop: '1px solid var(--border)',
              }}
            >
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ed-btn-secondary cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <a
                href={activeVideo.url}
                target="_blank"
                rel="noreferrer"
                className="sm:hidden inline-flex items-center gap-1 text-xs font-bold"
                style={{ color: 'var(--yt-red)' }}
              >
                <Youtube className="w-4 h-4" />
                <span>YouTube</span>
              </a>

              <span className="hidden sm:inline text-xs font-medium" style={{ color: 'var(--fg-muted)' }}>
                {INSTITUTE.name} · {INSTITUTE.handle}
              </span>

              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ed-btn-primary cursor-pointer"
              >
                <span>Next Lecture</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
