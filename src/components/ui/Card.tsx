import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import './ui.css';

interface CardProps {
  /** Có `to` thì cả thẻ là liên kết và có hiệu ứng hover. */
  to?: string;
  /** Thẻ mờ, không tương tác (ví dụ: chuyên đề sắp ra mắt). */
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

export default function Card({
  to,
  disabled = false,
  className = '',
  children,
}: CardProps) {
  const cls = [
    'ui-card',
    to && !disabled ? 'ui-card--link' : '',
    disabled ? 'ui-card--disabled' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (to && !disabled) {
    return (
      <Link to={to} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <div className={cls} aria-disabled={disabled || undefined}>
      {children}
    </div>
  );
}
