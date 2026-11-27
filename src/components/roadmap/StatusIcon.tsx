import type { TopicStatus } from './model';

interface StatusIconProps {
  status: TopicStatus;
  size?: number;
}

/** Biểu tượng trạng thái: dấu tích / vòng mở / ổ khoá. Màu lấy từ `color`. */
export default function StatusIcon({ status, size = 14 }: StatusIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (status === 'done') {
    return (
      <svg {...common}>
        <circle cx="8" cy="8" r="6.5" fill="currentColor" stroke="none" />
        <path d="M5 8.2 7.1 10.2 11 6" stroke="var(--bg)" />
      </svg>
    );
  }
  if (status === 'locked') {
    return (
      // "Nên học sau": vòng nét đứt, không dùng ổ khoá vì chủ đề vẫn mở được.
      <svg {...common}>
        <circle cx="8" cy="8" r="6" strokeDasharray="2.6 2.4" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="8" cy="8" r="6" />
      <circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Dấu hiệu chủ đề có mô phỏng code. */
export function VizIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 2.8v10.4L13 8z" fill="currentColor" />
    </svg>
  );
}
