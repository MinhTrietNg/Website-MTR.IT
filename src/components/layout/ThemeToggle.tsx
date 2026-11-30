import type { ReactNode } from 'react';
import { useTheme, type ThemeChoice } from '@/lib/theme';
import './ThemeToggle.css';

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  width: 18,
  height: 18,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

function SunIcon() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  );
}

function SystemIcon() {
  return (
    <svg {...ICON_PROPS}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

const OPTIONS: { value: ThemeChoice; label: string; icon: ReactNode }[] = [
  { value: 'light', label: 'Sáng', icon: <SunIcon /> },
  { value: 'dark', label: 'Tối', icon: <MoonIcon /> },
  { value: 'system', label: 'Theo máy', icon: <SystemIcon /> },
];

/** Nút đổi chế độ ba trạng thái: Sáng / Tối / Theo máy. */
export default function ThemeToggle() {
  const { choice, setChoice } = useTheme();
  return (
    <div className="theme-toggle" role="group" aria-label="Chế độ hiển thị">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          className="theme-toggle__btn"
          aria-pressed={choice === o.value}
          aria-label={`Chế độ ${o.label.toLowerCase()}`}
          title={o.label}
          onClick={() => setChoice(o.value)}
        >
          {o.icon}
        </button>
      ))}
    </div>
  );
}
