import { Check, ArrowRight, PlayCircle } from 'lucide-react';
import { INSTITUTE } from '../../data/landingData';

const PORTAL_POINTS = [
  'Recorded Hindi-medium lectures organized by subject & chapter',
  'Student dashboard showing watched vs. remaining videos',
  'Notification preferences & upcoming practice quizzes',
];

export default function PortalBannerSection({ onOpenAuth }) {
  return (
    <section className="px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
      <div className="max-w-[1280px] mx-auto">
        <div className="banner-gradient rounded-2xl overflow-hidden px-6 py-8 sm:px-10 sm:py-10 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7">
            <span
              className="inline-block px-3 py-1 rounded-full text-[11px] font-bold mb-4"
              style={{
                backgroundColor: 'var(--surface)',
                color: 'var(--primary)',
                border: '1px solid var(--primary-border)',
              }}
            >
              Student &amp; Faculty Portal
            </span>

            <h2
              className="text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] leading-tight"
              style={{ color: 'var(--fg)' }}
            >
              Track every Class 6 lecture inside one cheerful portal!
            </h2>

            <ul className="mt-5 space-y-2.5">
              {PORTAL_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm font-medium"
                  style={{ color: 'var(--fg-secondary)' }}
                >
                  <span
                    className="w-5 h-5 rounded-full shrink-0 mt-0.5 flex items-center justify-center"
                    style={{ backgroundColor: 'var(--primary)', color: '#ffffff' }}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="px-6 py-2.5 rounded-lg text-sm font-semibold ed-btn-primary inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Create Student Account</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold ed-btn-secondary cursor-pointer"
              >
                Faculty Sign In
              </button>
            </div>
          </div>

          {/* Right Mini Dashboard Phone Preview */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div
              className="w-full max-w-[295px] rounded-[24px] p-4 ed-elevated"
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[9px] font-extrabold"
                    style={{
                      background: 'linear-gradient(135deg, #4f46e5 0%, #1e1b4b 100%)',
                      color: '#fbbf24',
                    }}
                  >
                    JNV
                  </span>
                  <span className="text-xs font-bold" style={{ color: 'var(--fg)' }}>
                    {INSTITUTE.name}
                  </span>
                </div>
                <span
                  className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold"
                  style={{
                    backgroundColor: 'var(--primary-soft)',
                    color: 'var(--primary)',
                  }}
                >
                  Class 6
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3.5">
                {[
                  { label: 'Total', value: '14', bg: 'var(--primary-soft)', color: 'var(--primary)' },
                  { label: 'Watched', value: '8', bg: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' },
                  { label: 'Left', value: '6', bg: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl p-2.5 text-center"
                    style={{ backgroundColor: stat.bg }}
                  >
                    <div className="text-base font-extrabold leading-none" style={{ color: stat.color }}>
                      {stat.value}
                    </div>
                    <div className="text-[10px] mt-1 font-medium" style={{ color: 'var(--fg-secondary)' }}>
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mb-3.5">
                <div className="flex justify-between text-[10px] mb-1.5" style={{ color: 'var(--fg-muted)' }}>
                  <span>Overall Progress</span>
                  <span className="font-bold" style={{ color: 'var(--primary)' }}>
                    57%
                  </span>
                </div>
                <div
                  className="h-2 w-full rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--surface-strong)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: '57%',
                      background: 'linear-gradient(90deg, #4f46e5 0%, #6366f1 100%)',
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                {[
                  { title: 'Number System — Ch. 1', meta: 'Maths · 33:00', color: 'var(--primary)' },
                  { title: 'EVS: Transportation', meta: 'EVS · 24:30', color: 'var(--accent-emerald)' },
                ].map((row) => (
                  <div
                    key={row.title}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold truncate" style={{ color: 'var(--fg)' }}>
                        {row.title}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--fg-muted)' }}>
                        {row.meta}
                      </div>
                    </div>
                    <PlayCircle className="w-4 h-4 shrink-0" style={{ color: row.color }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
