import {
  GraduationCap,
  Shield,
  Calculator,
  Brain,
  Globe,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { COURSE_CATEGORIES } from '../../data/landingData';

const CATEGORY_THEME = {
  jnvst: { icon: GraduationCap, arc: 'var(--primary-soft)', color: 'var(--primary)' },
  sainik: { icon: Shield, arc: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' },
  maths: { icon: Calculator, arc: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' },
  mat: { icon: Brain, arc: 'var(--accent-violet-soft)', color: 'var(--accent-violet)' },
  'evs-gk': { icon: Globe, arc: 'var(--accent-sky-soft)', color: 'var(--accent-sky)' },
  language: { icon: BookOpen, arc: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' },
};

export default function CourseCategoriesSection() {
  return (
    <section id="courses" className="pt-20 sm:pt-24 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1280px] mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-3"
            style={{
              backgroundColor: 'var(--primary-soft)',
              color: 'var(--primary)',
            }}
          >
            Focused on Class 6 Only
          </span>
          <h2
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em]"
            style={{ color: 'var(--fg)' }}
          >
            Class 6 Courses &amp; Subjects
          </h2>
          <p className="mt-2.5 text-sm sm:text-base" style={{ color: 'var(--fg-muted)' }}>
            Dedicated preparation for Jawahar Navodaya Vidyalaya (JNVST) &amp; Sainik School Class
            6 entrance exams — clear, friendly, and easy to follow.
          </p>
        </div>

        {/* 3x2 Category Grid with soft pastel right-side arcs (matching PW reference!) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {COURSE_CATEGORIES.map((cat) => {
            const theme = CATEGORY_THEME[cat.id] || CATEGORY_THEME.jnvst;
            const Icon = theme.icon;
            return (
              <div
                key={cat.id}
                className="ed-card relative overflow-hidden p-6 flex flex-col justify-between min-h-[215px] group"
              >
                {/* Soft pastel curved wash on the right */}
                <div
                  className="pointer-events-none absolute -right-14 top-1/2 -translate-y-1/2 w-[178px] h-[205px] rounded-full transition-transform duration-300 group-hover:scale-105"
                  style={{ backgroundColor: theme.arc }}
                />

                {/* Icon Badge */}
                <div
                  className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm"
                  style={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border)',
                    color: theme.color,
                  }}
                >
                  <Icon className="w-6 h-6" />
                </div>

                {/* Content */}
                <div className="relative z-10 pr-20">
                  <h3 className="text-lg sm:text-xl font-bold tracking-tight" style={{ color: 'var(--fg)' }}>
                    {cat.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--fg-muted)' }}>
                    {cat.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {cat.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--surface)',
                          color: 'var(--fg-secondary)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <a
                  href="#lectures"
                  className="relative z-10 mt-6 inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold w-fit"
                  style={{ color: 'var(--fg)' }}
                >
                  <span>Explore Lectures</span>
                  <span
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center transition-transform duration-150 group-hover:translate-x-1"
                    style={{
                      backgroundColor: theme.arc,
                      color: theme.color,
                    }}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
