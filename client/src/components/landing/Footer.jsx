import { Youtube, MapPin } from 'lucide-react';
import { INSTITUTE, FOOTER_COLUMNS } from '../../data/landingData';
import { BrandLogo } from './Navbar';

export default function Footer({ onOpenAuth }) {
  return (
    <footer
      className="pt-14 pb-8 px-4 sm:px-6 lg:px-8"
      style={{
        borderTop: '1px solid var(--border)',
        backgroundColor: 'var(--bg)',
      }}
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12">
          {/* Brand Summary */}
          <div className="lg:col-span-5 space-y-4">
            <BrandLogo showSub />
            <p className="text-sm leading-relaxed max-w-sm" style={{ color: 'var(--fg-muted)' }}>
              {INSTITUTE.hindiSub}. Dedicated Class 6 entrance preparation for Jawahar Navodaya
              Vidyalaya (JNVST) &amp; Sainik School students.
            </p>

            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--primary)' }}>
              <MapPin className="w-3.5 h-3.5" />
              <span>{INSTITUTE.location}</span>
            </div>

            <div className="pt-1">
              <div className="text-xs font-semibold mb-2.5" style={{ color: 'var(--fg)' }}>
                Follow us on YouTube
              </div>
              <a
                href={INSTITUTE.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-opacity hover:opacity-85"
                style={{
                  backgroundColor: 'var(--yt-red-soft)',
                  color: 'var(--yt-red)',
                  border: '1px solid var(--border)',
                }}
              >
                <Youtube className="w-4 h-4" />
                <span>{INSTITUTE.handle}</span>
              </a>
            </div>
          </div>

          {/* 3 Link Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--fg)' }}>
                  {col.title}
                </h3>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {link.action ? (
                        <button
                          type="button"
                          onClick={() => onOpenAuth(link.action)}
                          className="text-sm transition-colors hover:opacity-100 cursor-pointer text-left"
                          style={{ color: 'var(--fg-muted)' }}
                        >
                          {link.label}
                        </button>
                      ) : (
                        <a
                          href={link.href}
                          target={link.external ? '_blank' : undefined}
                          rel={link.external ? 'noreferrer' : undefined}
                          className="text-sm transition-colors hover:opacity-100"
                          style={{ color: 'var(--fg-muted)' }}
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div
          className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
          style={{ borderTop: '1px solid var(--border)', color: 'var(--fg-muted)' }}
        >
          <span>© {new Date().getFullYear()} {INSTITUTE.name}. All rights reserved.</span>
          <span className="font-semibold" style={{ color: 'var(--primary)' }}>
            {INSTITUTE.tagline}
          </span>
        </div>
      </div>
    </footer>
  );
}
