import {
  PlayCircle,
  GraduationCap,
  FileCheck2,
  TrendingUp,
  ArrowRight,
  MapPin,
  BookOpenCheck,
  UserRound,
} from 'lucide-react';
import { INSTITUTE, HERO_HIGHLIGHTS } from '../../data/landingData';

const HIGHLIGHT_STYLE = {
  videos: {
    icon: PlayCircle,
    bg: 'var(--yt-red-soft)',
    color: 'var(--yt-red)',
  },
  class6: {
    icon: GraduationCap,
    bg: 'var(--primary-soft)',
    color: 'var(--primary)',
  },
  mcqs: {
    icon: FileCheck2,
    bg: 'var(--accent-amber-soft)',
    color: 'var(--accent-amber)',
  },
  revision: {
    icon: TrendingUp,
    bg: 'var(--accent-emerald-soft)',
    color: 'var(--accent-emerald)',
  },
};

export default function HeroSection({ onOpenAuth }) {
  return (
    <section id="home" className="relative">
      {/* Cheerful soft indigo + warm saffron backdrop flowing seamlessly behind fixed navbar */}
      <div className="hero-backdrop pt-28 sm:pt-32 lg:pt-36 pb-24 sm:pb-28 lg:pb-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 text-center lg:text-left">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-5"
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--primary-border)',
                color: 'var(--primary)',
              }}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{INSTITUTE.location}</span>
              <span style={{ color: 'var(--border-strong)' }}>|</span>
              <span style={{ color: 'var(--accent-amber)' }}>JNVST 2027</span>
            </div>

            <h1
              className="text-3xl sm:text-4xl lg:text-[48px] font-extrabold tracking-[-0.03em] leading-[1.13]"
              style={{ color: 'var(--fg)' }}
            >
              Class 6{' '}
              <span style={{ color: 'var(--primary)' }}>Navodaya &amp; Sainik School</span>{' '}
              Preparation
            </h1>

            <p
              className="mt-4 text-sm sm:text-base font-semibold"
              style={{ color: 'var(--accent-amber)' }}
            >
              {INSTITUTE.hindiMotto}
            </p>

            <p
              className="mt-2.5 text-sm sm:text-base max-w-xl mx-auto lg:mx-0 leading-relaxed"
              style={{ color: 'var(--fg-secondary)' }}
            >
              Simple Hindi-medium video lectures, important MCQs, and chapter-wise progress
              tracking built specially for Class 5 students preparing for Class 6 entrance exams.
            </p>

            <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="px-7 py-3 rounded-lg text-sm font-semibold cursor-pointer ed-btn-primary inline-flex items-center gap-2"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#lectures"
                className="px-6 py-3 rounded-lg text-sm font-semibold ed-btn-secondary inline-flex items-center gap-2"
              >
                <PlayCircle className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                <span>Watch Free Classes</span>
              </a>
            </div>
          </div>

          {/* Right Column: Cheerful Mentor ↔ Student Visual */}
          <div className="lg:col-span-6 flex items-center justify-center">
            {/* Mobile Clean Conversation Stack (no overlap on narrow phones) */}
            <div className="sm:hidden w-full max-w-[360px] space-y-3.5 text-left">
              <div className="flex items-start justify-end gap-2.5">
                <div
                  className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-xs font-semibold ed-elevated"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--fg)',
                  }}
                >
                  Sir, how do I start JNVST 2027 prep?
                </div>
                <div
                  className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center border-2 shadow-sm"
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#ffffff',
                    borderColor: 'var(--bg)',
                  }}
                >
                  <UserRound className="w-5 h-5" />
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div
                  className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center border-2 shadow-sm"
                  style={{
                    background: 'linear-gradient(135deg, #4f46e5 0%, #312e81 100%)',
                    color: '#ffffff',
                    borderColor: 'var(--bg)',
                  }}
                >
                  <BookOpenCheck className="w-5 h-5" />
                </div>
                <div
                  className="rounded-2xl rounded-tl-sm px-4 py-3 text-xs leading-relaxed font-medium shadow-md"
                  style={{
                    backgroundColor: '#1e1b4b',
                    color: '#ffffff',
                  }}
                >
                  Learn chapter-by-chapter in simple Hindi, practise daily MCQs, and track every lecture right here!
                </div>
              </div>
            </div>

            {/* Desktop / Tablet Orbital Visual */}
            <div className="hidden sm:block relative w-full max-w-[490px] h-[320px]">
              {/* Soft Orbit Rings with tasteful colored dots */}
              <div
                className="absolute left-4 bottom-2 w-[230px] h-[230px] rounded-full border-2 border-dashed"
                style={{ borderColor: 'var(--primary-border)' }}
              >
                <span
                  className="absolute -top-2 left-12 w-3.5 h-3.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-amber)' }}
                />
                <span
                  className="absolute bottom-8 -right-1.5 w-3 h-3 rounded-full"
                  style={{ backgroundColor: 'var(--primary)' }}
                />
              </div>

              <div
                className="absolute right-4 top-2 w-[215px] h-[215px] rounded-full border-2 border-dashed"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <span
                  className="absolute top-6 -left-1.5 w-3 h-3 rounded-full"
                  style={{ backgroundColor: 'var(--accent-emerald)' }}
                />
                <span
                  className="absolute -bottom-2 right-14 w-3.5 h-3.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-rose)' }}
                />
              </div>

              {/* Mentor Node */}
              <div className="absolute left-10 bottom-8 flex flex-col items-center">
                <div
                  className="w-28 h-28 rounded-full flex flex-col items-center justify-center ed-elevated border-4"
                  style={{
                    background: 'linear-gradient(135deg, #4f46e5 0%, #312e81 100%)',
                    color: '#ffffff',
                    borderColor: 'var(--bg)',
                  }}
                >
                  <BookOpenCheck className="w-9 h-9" />
                  <span className="text-[10px] font-bold tracking-wide mt-1">MENTOR</span>
                </div>
                <span
                  className="mt-2 text-[11px] font-bold px-3 py-0.5 rounded-full ed-elevated"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--primary)',
                  }}
                >
                  {INSTITUTE.name}
                </span>
              </div>

              {/* Student Node */}
              <div className="absolute right-10 top-6 flex flex-col items-center">
                <div
                  className="w-24 h-24 rounded-full flex flex-col items-center justify-center ed-elevated border-4"
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#ffffff',
                    borderColor: 'var(--bg)',
                  }}
                >
                  <UserRound className="w-8 h-8" />
                  <span className="text-[10px] font-bold tracking-wide mt-0.5">CLASS 6</span>
                </div>
              </div>

              {/* Student Chat Bubble */}
              <div
                className="absolute right-28 top-14 max-w-[225px] rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-xs font-semibold ed-elevated"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--fg)',
                }}
              >
                Sir, how do I start JNVST 2027 prep?
              </div>

              {/* Mentor Reply Bubble */}
              <div
                className="absolute left-32 bottom-[72px] max-w-[255px] rounded-2xl rounded-bl-sm px-4 py-3 text-xs leading-relaxed font-medium shadow-lg"
                style={{
                  backgroundColor: '#1e1b4b',
                  color: '#ffffff',
                }}
              >
                Learn chapter-by-chapter in simple Hindi, practise daily MCQs, and track every lecture right here!
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping 4-Column Highlights Card */}
      <div className="relative z-10 max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 -mt-14 sm:-mt-16">
        <div className="ed-elevated rounded-2xl px-5 py-6 sm:px-8 sm:py-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0">
            {HERO_HIGHLIGHTS.map((item, idx) => {
              const cfg = HIGHLIGHT_STYLE[item.id] || HIGHLIGHT_STYLE.class6;
              const Icon = cfg.icon;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col items-center text-center px-3 ${
                    idx !== 0 ? 'lg:border-l' : ''
                  }`}
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
                    style={{
                      backgroundColor: cfg.bg,
                      color: cfg.color,
                    }}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="text-[15px] font-bold" style={{ color: 'var(--fg)' }}>
                    {item.title}
                  </div>
                  <div className="text-xs mt-1" style={{ color: 'var(--fg-muted)' }}>
                    {item.subtitle}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
