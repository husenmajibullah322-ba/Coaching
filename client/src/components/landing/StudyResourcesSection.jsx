import { PlayCircle, FileText, Lock, ArrowRight } from 'lucide-react';
import { STUDY_RESOURCES } from '../../data/landingData';

const RESOURCE_STYLE = {
  lectures: {
    icon: PlayCircle,
    bg: 'var(--accent-sky-soft)',
    color: 'var(--accent-sky)',
  },
  mcqs: {
    icon: FileText,
    bg: 'var(--accent-amber-soft)',
    color: 'var(--accent-amber)',
  },
  tests: {
    icon: Lock,
    bg: 'var(--accent-emerald-soft)',
    color: 'var(--accent-emerald)',
  },
};

export default function StudyResourcesSection({ onOpenAuth }) {
  return (
    <section
      id="resources"
      className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
      style={{ borderTop: '1px solid var(--border)' }}
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <h2
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em]"
            style={{ color: 'var(--fg)' }}
          >
            Study Resources
          </h2>
          <p className="mt-2.5 text-sm sm:text-base" style={{ color: 'var(--fg-muted)' }}>
            Simple, joyful, and exam-focused learning material built around the Class 6 Navodaya syllabus.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {STUDY_RESOURCES.map((res) => {
            const style = RESOURCE_STYLE[res.id] || RESOURCE_STYLE.lectures;
            const Icon = style.icon;
            const isSoon = res.status === 'Coming Soon';
            return (
              <div
                key={res.id}
                className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-transform duration-180 hover:-translate-y-0.5"
                style={{
                  backgroundColor: style.bg,
                  border: '1px solid var(--border)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shadow-sm"
                      style={{
                        backgroundColor: 'var(--surface)',
                        color: style.color,
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: 'var(--surface)',
                        color: isSoon ? 'var(--fg-muted)' : style.color,
                        border: '1px solid var(--border)',
                      }}
                    >
                      {res.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold tracking-tight" style={{ color: 'var(--fg)' }}>
                    {res.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--fg-secondary)' }}>
                    {res.description}
                  </p>
                </div>

                <div className="mt-6 pt-4" style={{ borderTop: '1px solid rgba(100,116,139,0.2)' }}>
                  {res.action ? (
                    <button
                      type="button"
                      onClick={() => onOpenAuth(res.action)}
                      className="inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer hover:opacity-80 transition-opacity"
                      style={{ color: style.color }}
                    >
                      <span>{res.cta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <a
                      href={res.href}
                      className="inline-flex items-center gap-1.5 text-sm font-bold hover:opacity-80 transition-opacity"
                      style={{ color: style.color }}
                    >
                      <span>{res.cta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
