import type { ReactNode } from 'react';

/** Nét vẽ của icon theo id chuyên đề; thiếu thì dùng icon sách chung. */
const PATHS: Record<string, ReactNode> = {
  'cpp-basics': (
    <>
      <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
      <path d="M13.5 5l-3 14" />
    </>
  ),
  'algo-basics': (
    <>
      <path d="M4 19h3M4 14h7M4 9h11M4 4h15" />
      <path d="M19 10v10M16.5 17.5L19 20l2.5-2.5" />
    </>
  ),
  math: (
    <>
      <path d="M18 5H6l6 7-6 7h12" />
    </>
  ),
  dp: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </>
  ),
  'data-structures': (
    <>
      <circle cx="12" cy="5" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M10.6 7.1L7.4 15.9M13.4 7.1l3.2 8.8" />
    </>
  ),
  graph: (
    <>
      <circle cx="5" cy="12" r="2.5" />
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="M7.3 10.9l8.4-4.2M7.3 13.1l8.4 4.2M18 8v8" />
    </>
  ),
  strings: (
    <>
      <path d="M4 18l4.5-12L13 18M5.7 14h5.6" />
      <path d="M15 10h5M15 14h5M15 18h3" />
    </>
  ),
  geometry: (
    <>
      <path d="M12 3l8.5 15h-17z" />
      <circle cx="12" cy="3" r="1" />
      <path d="M12 18v-6" />
    </>
  ),
  advanced: (
    <>
      <path d="M3 20l6-10 4 6 3-4 5 8z" />
      <path d="M15 6V3l3 1.5L15 6" />
    </>
  ),
};

const FALLBACK = (
  <>
    <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
    <path d="M4 19V5M8 7h7" />
  </>
);

/** Icon nét 1.75 của chuyên đề, 20×20, kế thừa màu chữ. */
export default function SubjectIcon({ id }: { id: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[id] ?? FALLBACK}
    </svg>
  );
}
