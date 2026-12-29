import { useState } from 'react';
import { Youtube, PlaySquare, Zap, ArrowRight } from 'lucide-react';
import { INSTITUTE, YOUTUBE_HIGHLIGHTS } from '../../data/landingData';

export default function YoutubeCommunitySection({ onOpenAuth }) {
  const [logoError, setLogoError] = useState(false);

  return (
    <section
      id="youtube"
      className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
      style={{ borderTop: '1px solid var(--border)' }}
    >
      <div className="max-w-[1160px] mx-auto text-center">
        <h2
          className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em]"
          style={{ color: 'var(--fg)' }}
        >
          Join The <span style={{ color: 'var(--primary)' }}>{INSTITUTE.name}</span> Family, Today!
        </h2>
        <p className="mt-2.5 text-sm sm:text-base max-w-xl mx-auto" style={{ color: 'var(--fg-muted)' }}>
          Subscribe to {INSTITUTE.handle} on YouTube for free Class 6 Navodaya &amp; Sainik School
          lectures, MCQs, and quick revision tricks.
        </p>

        {/* PW Screenshot 4 style warm amber side cards + featured brand center card */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {YOUTUBE_HIGHLIGHTS.map((card, idx) => {
            const Icon = idx === 1 ? Youtube : idx === 0 ? PlaySquare : Zap;
            if (card.featured) {
              return (
                <a
                  key={card.title}
                  href={card.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-2xl p-7 flex flex-col items-center justify-center text-center group transition-transform duration-200 hover:-translate-y-1 shadow-lg"
                  style={{
                    background: 'linear-gradient(135deg, #312e81 0%, #4f46e5 100%)',
                    color: '#ffffff',
                  }}
                >
                  {!logoError ? (
                    <img
                      src={INSTITUTE.logoUrl}
                      alt={INSTITUTE.name}
                      onError={() => setLogoError(true)}
                      className="w-16 h-16 rounded-full object-cover mb-4 border-2 border-white/80 shadow-md transition-transform duration-200 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center mb-4">
                      <Youtube className="w-7 h-7 text-white" />
                    </div>
                  )}
                  <div className="text-lg font-extrabold tracking-tight">{card.title}</div>
                  <div className="text-sm font-bold mt-1 text-amber-300">{card.stat}</div>
                  <div className="text-xs mt-1.5 text-white/80">{card.desc}</div>
                </a>
              );
            }

            return (
              <a
                key={card.title}
                href={card.href}
                target="_blank"
                rel="noreferrer"
                className="rounded-2xl p-7 flex flex-col items-center justify-center text-center group transition-transform duration-200 hover:-translate-y-1"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  border: '1px solid var(--border)',
                  color: 'var(--fg)',
                }}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 shadow-sm transition-transform duration-200 group-hover:scale-105"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--yt-red)',
                  }}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="text-lg font-bold tracking-tight">{card.title}</div>
                <div className="text-sm font-bold mt-1" style={{ color: 'var(--accent-amber)' }}>
                  {card.stat}
                </div>
                <div className="text-xs mt-1.5" style={{ color: 'var(--fg-secondary)' }}>
                  {card.desc}
                </div>
              </a>
            );
          })}
        </div>

        <div className="mt-10">
          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="px-9 py-3 rounded-lg text-sm font-semibold ed-btn-primary inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
