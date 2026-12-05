import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ScrollProgress } from '@/components/ui/ScrollProgress';
import { ACCOUNTS_ENABLED } from '@/lib/auth/flag';
import { useGoToRoadmap } from '@/lib/navigation';
import { useScrollManager } from '@/lib/scroll';
import { orderedSubjects } from '@/lib/taxonomy';
import { useNextStudy } from './nextStudy';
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

/** `true` khi trang đã cuộn quá ngưỡng nhỏ; listener passive, chỉ đổi state khi qua ngưỡng. */
function useScrolled(threshold = 8): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const year = new Date().getFullYear();
  useScrollManager();
  const goToRoadmap = useGoToRoadmap();
  const resume = useNextStudy();
  const resumeLabel = resume?.kind === 'resume' ? 'Học tiếp' : 'Bắt đầu';
  const subjects = useMemo(() => orderedSubjects().filter((o) => o.open), []);
  const scrolled = useScrolled();

  return (
    <div className="layout-root">
      <ScrollProgress />
      <a className="layout-skip" href="#noi-dung" onClick={(e) => {
        // HashRouter: không đổi hash, chỉ chuyển focus vào nội dung.
        e.preventDefault();
        document.getElementById('noi-dung')?.focus();
      }}>
        Bỏ qua điều hướng
      </a>
      <header className={`layout-header${scrolled ? ' is-scrolled' : ''}`}>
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
              Lộ trình
            </Link>
            <SubjectMenu />
            {/* NavLink tự gắn aria-current="page" khi đang ở đúng trang. */}
            <NavLink
              to="/de-thi"
              className={({ isActive }) =>
                `layout-nav-link layout-nav-exams${isActive ? ' is-active' : ''}`
              }
            >
              Kho đề
            </NavLink>
            <NavLink
              to="/on-tap"
              className={({ isActive }) =>
                `layout-nav-link layout-nav-review${isActive ? ' is-active' : ''}`
              }
            >
              Ôn tập
            </NavLink>
            <NavLink
              to="/tien-do"
              className={({ isActive }) =>
                `layout-nav-link layout-nav-progress${isActive ? ' is-active' : ''}`
              }
            >
              Tiến độ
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
              </span>
              {/* Màn rất hẹp: chỉ còn chữ ngắn "Học" cạnh biểu tượng. */}
              <span className="layout-resume-short" aria-hidden="true">
                Học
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
              Thuật toán và C++ cho học sinh chuyên Tin.
              <span className="layout-footer-meta"> © {year}</span>
            </p>
          </div>

          <nav className="layout-footer-nav" aria-label="Chân trang">
            {/* Hai nhóm liên kết: Học (lộ trình, chuyên đề) và Luyện. */}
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
                  <Link to="/lo-trinh">Lộ trình cá nhân</Link>
                </li>
                {subjects.map((o) => (
                  <li key={o.subject.id}>
                    <Link to={`/hoc/${o.subject.id}`}>{o.subject.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="layout-footer-group layout-footer-group-practice">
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
                  <Link to="/tien-do">Tiến độ</Link>
                </li>
              </ul>
            </div>
            {/* Ba trang văn bản (chính sách dữ liệu, điều khoản, phụ huynh) còn là bản nháp
                chưa rà pháp lý: route vẫn có nhưng chưa đặt liên kết ở đây. */}
          </nav>
        </div>
      </footer>
    </div>
  );
}
