import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import './AppLayout.css';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/hoc/graph', label: 'Lý thuyết đồ thị' },
];

function navClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'layout-nav-link is-active' : 'layout-nav-link';
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const year = new Date().getFullYear();

  return (
    <div className="layout-root">
      <a className="layout-skip" href="#noi-dung">
        Bỏ qua điều hướng
      </a>
      <header className="layout-header">
        <div className="container layout-header-inner">
          <Link to="/" className="layout-logo" aria-label="MTR.IT - Trang chủ">
            <span className="layout-logo-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="layout-logo-text">
              MTR<span className="layout-logo-dot">.</span>IT
            </span>
          </Link>
          <nav className="layout-nav" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="noi-dung" className="layout-main" tabIndex={-1}>
        {children}
      </main>

      <footer className="layout-footer">
        <div className="container layout-footer-inner">
          <div className="layout-footer-brand">
            <span className="layout-footer-logo">MTR.IT</span>
            <span className="layout-footer-note">
              Học thuật toán trực quan cho kỳ thi HSG Tin học.
            </span>
          </div>
          <span className="layout-footer-meta">© {year} MTR.IT</span>
        </div>
      </footer>
    </div>
  );
}
