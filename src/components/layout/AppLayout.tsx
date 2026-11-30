import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useGoToRoadmap } from '@/lib/navigation';
import { useResumeTarget } from '@/lib/resume';
import { useScrollManager } from '@/lib/scroll';
import { groupByTrack, orderedSubjects } from '@/lib/taxonomy';
import SubjectMenu from './SubjectMenu';
import ThemeToggle from './ThemeToggle';
import './AppLayout.css';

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
  const groups = useMemo(() => groupByTrack(orderedSubjects()), []);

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
          </nav>

          <ThemeToggle />

          {resume && (
            <Link
              to={resume.href}
              className="layout-resume"
              title={`${resumeLabel}: ${resume.title}`}
            >
              <PlayIcon />
              <span className="layout-resume-text">
                {resumeLabel}: <span className="layout-resume-name">{resume.title}</span>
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
            <span className="layout-footer-logo">MTR.IT</span>
            <p className="layout-footer-note">
              Học lập trình thi đấu trực quan, từ C++ cơ bản tới kỳ thi HSG Quốc gia.
            </p>
            <span className="layout-footer-meta">© {year} MTR.IT</span>
          </div>

          <nav className="layout-footer-subjects" aria-label="Chuyên đề">
            {groups.map(({ track, items }) => (
              <div key={track.id} className="layout-footer-col">
                <h2 className="layout-footer-title">{track.label}</h2>
                <ul className="layout-footer-list">
                  {items.map((o) => (
                    <li key={o.subject.id}>
                      {o.open ? (
                        <Link to={`/hoc/${o.subject.id}`}>{o.subject.title}</Link>
                      ) : (
                        <span className="layout-footer-soon">
                          {o.subject.title} <span>· Sắp có</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="layout-footer-col">
            <h2 className="layout-footer-title">Bắt đầu</h2>
            <ul className="layout-footer-list">
              <li>
                <button type="button" className="layout-footer-btn" onClick={goToRoadmap}>
                  Lộ trình tổng
                </button>
              </li>
              {resume && (
                <li>
                  <Link to={resume.href}>
                    {resumeLabel}: {resume.title}
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
