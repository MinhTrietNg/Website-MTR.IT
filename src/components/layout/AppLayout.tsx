import { lazy, Suspense, useMemo, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ACCOUNTS_ENABLED } from '@/lib/auth/flag';
import { useGoToRoadmap } from '@/lib/navigation';
import { useResumeTarget } from '@/lib/resume';
import { useScrollManager } from '@/lib/scroll';
import { orderedSubjects } from '@/lib/taxonomy';
import SubjectMenu from './SubjectMenu';
import ThemeToggle from './ThemeToggle';
import './AppLayout.css';

// Nạp lười và chỉ khi bật cờ: bản build tắt cờ không hiện cũng không tải mã
// tài khoản.
const AccountLink = ACCOUNTS_ENABLED ? lazy(() => import('@/lib/auth/AccountLink')) : null;

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M5 3.5v9l7-4.5z" fill="currentColor" />
    </svg>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const year = new Date().getFullYear();
  useScrollManager();
  const goToRoadmap = useGoToRoadmap();
  const resume = useResumeTarget();
  const resumeLabel = resume?.kind === 'resume' ? 'Học tiếp' : 'Bắt đầu';
  const subjects = useMemo(() => orderedSubjects().filter((o) => o.open), []);

  return (
    <div className="layout-root">
      <a className="layout-skip" href="#noi-dung" onClick={(e) => {
        // HashRouter: không đổi hash, chỉ chuyển focus vào nội dung.
        e.preventDefault();
        document.getElementById('noi-dung')?.focus();
      }}>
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
            <Link
              to="/"
              className="layout-nav-link layout-nav-roadmap"
              onClick={(e) => {
                // Link thật (mở tab mới được); bấm thường thì cuộn tới #lo-trinh.
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                goToRoadmap();
              }}
            >
              Lộ trình học
            </Link>
            <SubjectMenu />
            {/* NavLink tự gắn aria-current="page" khi đang ở /tien-do. */}
            <NavLink
              to="/tien-do"
              className={({ isActive }) =>
                `layout-nav-link layout-nav-progress${isActive ? ' is-active' : ''}`
              }
            >
              Tiến độ
            </NavLink>
            <NavLink
              to="/on-tap"
              className={({ isActive }) =>
                `layout-nav-link layout-nav-review${isActive ? ' is-active' : ''}`
              }
            >
              Ôn tập
            </NavLink>
          </nav>

          <ThemeToggle />

          {AccountLink && (
            <Suspense fallback={null}>
              <AccountLink />
            </Suspense>
          )}

          {resume && (
            <Link
              to={resume.href}
              className="layout-resume"
              aria-label={`${resumeLabel}: ${resume.title}`}
              title={`${resumeLabel}: ${resume.title}`}
            >
              <PlayIcon />
              <span className="layout-resume-text" aria-hidden="true">
                {resumeLabel}
                <span className="layout-resume-name">: {resume.title}</span>
              </span>
            </Link>
          )}
        </div>
      </header>

      <main id="noi-dung" className="layout-main" tabIndex={-1}>
        {children}
      </main>

      <footer className="layout-footer">
        <div className="container layout-footer-inner">
          <div className="layout-footer-brand">
            <span className="layout-footer-logo">
              MTR<span className="layout-logo-dot">.</span>IT
            </span>
            <p className="layout-footer-note">
              Học thuật toán trực quan, từ C++ cơ bản tới kỳ thi HSG Quốc gia.
              <span className="layout-footer-meta"> © {year}</span>
            </p>
          </div>

          <nav className="layout-footer-nav" aria-label="Chân trang">
            {/* Ba nhóm liên kết: Học (lộ trình, chuyên đề), Luyện, Về trang (văn bản). */}
            <div className="layout-footer-group layout-footer-group-learn">
              <p className="layout-footer-heading" id="chan-trang-hoc">
                Học
              </p>
              <ul aria-labelledby="chan-trang-hoc">
                <li>
                  <button type="button" className="layout-footer-btn" onClick={goToRoadmap}>
                    Lộ trình
                  </button>
                </li>
                <li>
                  <Link to="/lo-trinh">Lộ trình của em</Link>
                </li>
                {subjects.map((o) => (
                  <li key={o.subject.id}>
                    <Link to={`/hoc/${o.subject.id}`}>{o.subject.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="layout-footer-group">
              <p className="layout-footer-heading" id="chan-trang-luyen">
                Luyện
              </p>
              <ul aria-labelledby="chan-trang-luyen">
                <li>
                  <Link to="/on-tap">Ôn tập</Link>
                </li>
                <li>
                  <Link to="/de-thi">Kho đề</Link>
                </li>
                <li>
                  <Link to="/so-tay">Sổ tay ăn điểm</Link>
                </li>
                <li>
                  <Link to="/tien-do">Tiến độ của tôi</Link>
                </li>
              </ul>
            </div>
            <div className="layout-footer-group">
              <p className="layout-footer-heading" id="chan-trang-ve-trang">
                Về trang
              </p>
              <ul aria-labelledby="chan-trang-ve-trang">
                <li>
                  <Link to="/chinh-sach-du-lieu">Chính sách dữ liệu</Link>
                </li>
                <li>
                  <Link to="/dieu-khoan">Điều khoản sử dụng</Link>
                </li>
                <li>
                  <Link to="/phu-huynh">Dành cho phụ huynh</Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>
      </footer>
    </div>
  );
}
