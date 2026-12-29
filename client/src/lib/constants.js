export const SUBJECTS = [
  'Mathematics',
  'Mental Ability',
  'EVS',
  'GK',
  'Hindi',
  'English',
  'Sainik School',
  'Exam Guide',
];

export const SUBJECT_BADGE_MAP = {
  Mathematics: { bg: 'var(--primary-soft)', color: 'var(--primary)' },
  'Mental Ability': { bg: 'var(--accent-violet-soft)', color: 'var(--accent-violet)' },
  EVS: { bg: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' },
  GK: { bg: 'var(--accent-sky-soft)', color: 'var(--accent-sky)' },
  Hindi: { bg: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' },
  English: { bg: 'var(--accent-rose-soft)', color: 'var(--accent-rose)' },
  'Sainik School': { bg: 'var(--accent-violet-soft)', color: 'var(--accent-violet)' },
  'Exam Guide': { bg: 'var(--accent-sky-soft)', color: 'var(--accent-sky)' },
};

export function getSubjectStyle(subject) {
  return SUBJECT_BADGE_MAP[subject] || { bg: 'var(--primary-soft)', color: 'var(--primary)' };
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
