import { Link } from 'react-router-dom';
import './Breadcrumb.css';

export interface CrumbItem {
  label: string;
  /** Đường dẫn của mục; mục cuối (trang hiện tại) bỏ trống. */
  to?: string;
}

interface BreadcrumbProps {
  items: CrumbItem[];
  className?: string;
}

/**
 * Đường dẫn dùng chung cho trang lộ trình và trang chủ đề. Mục cuối là trang
 * hiện tại: không có link, cắt "…" khi hẹp.
 */
export default function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  return (
    <nav className={`ui-crumb ${className}`.trim()} aria-label="Đường dẫn">
      <ol>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${i}-${item.label}`} aria-current={last ? 'page' : undefined}>
              {item.to && !last ? <Link to={item.to}>{item.label}</Link> : item.label}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
