import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import { FAQ_ITEMS } from '../../data/landingData';

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
      style={{
        borderTop: '1px solid var(--border)',
        backgroundColor: 'var(--surface-subtle)',
      }}
    >
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <h2
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.025em]"
            style={{ color: 'var(--fg)' }}
          >
            Frequently Asked Questions
          </h2>
          <p className="mt-2.5 text-sm sm:text-base" style={{ color: 'var(--fg-muted)' }}>
            Quick answers about JNV MISSIONS classes, portal access, and upcoming tests.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className="rounded-xl overflow-hidden transition-colors"
                style={{
                  backgroundColor: 'var(--surface)',
                  border: `1px solid ${isOpen ? 'var(--primary-border)' : 'var(--border)'}`,
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm sm:text-[15px] font-semibold" style={{ color: 'var(--fg)' }}>
                    {item.q}
                  </span>
                  <span
                    className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center"
                    style={{
                      backgroundColor: isOpen ? 'var(--primary)' : 'var(--primary-soft)',
                      color: isOpen ? '#ffffff' : 'var(--primary)',
                    }}
                  >
                    {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  </span>
                </button>
                {isOpen && (
                  <div
                    className="px-5 sm:px-6 pb-5 text-sm leading-relaxed"
                    style={{ color: 'var(--fg-secondary)' }}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
