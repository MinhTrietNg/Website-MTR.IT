import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ACCOUNTS_ENABLED } from '@/lib/auth/flag';
import { useAllProgress } from '@/lib/progress';
import { useMediaQuery } from '@/lib/media';
import { useGoToRoadmap } from '@/lib/navigation';
import { groupByTrack, orderedSubjects, padNo } from '@/lib/taxonomy';
import './SubjectMenu.css';

// Giống AppLayout: chỉ nạp khi bật cờ, bản build tắt cờ không có mục này.
const AccountLink = ACCOUNTS_ENABLED ? lazy(() => import('@/lib/auth/AccountLink')) : null;

function Chevron() {
  return (
    <svg className="subject-menu__chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BurgerIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      {open ? (
        <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" />
      ) : (
        <path d="M3 6h14M3 10h14M3 14h14" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" />
      )}
    </svg>
  );
}

/**
 * Menu "Chuyên đề": mẫu disclosure navigation (nút aria-expanded + danh sách link).
 * Desktop là bảng 3 cột theo track; mobile là tấm phủ toàn màn hình, cùng component.
 */
export default function SubjectMenu() {
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const mobile = useMediaQuery('(max-width: 767px)');
  const getDone = useAllProgress();
  const groups = useMemo(() => groupByTrack(orderedSubjects()), []);
  const inSubject = pathname.startsWith('/hoc/');
  const goToRoadmap = useGoToRoadmap();

  // Đổi route thì đóng.
  useEffect(() => {
    setOpen(false);
  }, [pathname, search]);

  // Esc đóng và trả focus về nút; bấm ra ngoài thì đóng.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  // Mobile: khoá cuộn trang khi tấm phủ mở.
  useEffect(() => {
    if (!open || !mobile) return;
    const root = document.documentElement;
    root.classList.add('is-menu-open');
    return () => root.classList.remove('is-menu-open');
  }, [open, mobile]);

  return (
    <div ref={rootRef} className="subject-menu">
      <button
        ref={buttonRef}
        type="button"
        className={inSubject ? 'layout-nav-link subject-menu__toggle is-active' : 'layout-nav-link subject-menu__toggle'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="subject-menu__label">Chuyên đề</span>
        <Chevron />
        <span className="subject-menu__burger">
          <BurgerIcon open={open} />
          <span className="visually-hidden">Mở menu</span>
        </span>
      </button>

      <div id={panelId} className="subject-menu__panel" data-open={open}>
        {/* Mobile: header chỉ còn nút ☰, các mục điều hướng chính đặt ở đầu menu. */}
        <div className="subject-menu__quick">
          <Link
            to="/"
            className="subject-menu__roadmap"
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              goToRoadmap();
            }}
          >
            Lộ trình học
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            to="/tien-do"
            className="subject-menu__roadmap"
            aria-current={pathname === '/tien-do' ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            Tiến độ của em
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            to="/on-tap"
            className="subject-menu__roadmap"
            aria-current={
              pathname === '/on-tap' || pathname.startsWith('/on-tap/') ? 'page' : undefined
            }
            onClick={() => setOpen(false)}
          >
            Ôn tập
            <span aria-hidden="true">→</span>
          </Link>
          {/* "Kho đề" và "Sổ tay ăn điểm" trên desktop chỉ có ở chân trang. */}
          <Link
            to="/de-thi"
            className="subject-menu__roadmap"
            aria-current={
              pathname === '/de-thi' || pathname.startsWith('/de-thi/') ? 'page' : undefined
            }
            onClick={() => setOpen(false)}
          >
            Kho đề
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            to="/so-tay"
            className="subject-menu__roadmap"
            aria-current={
              pathname === '/so-tay' || pathname.startsWith('/so-tay/') ? 'page' : undefined
            }
            onClick={() => setOpen(false)}
          >
            Sổ tay ăn điểm
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            to="/lo-trinh"
            className="subject-menu__roadmap"
            aria-current={pathname === '/lo-trinh' ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            Lộ trình của em
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        {/* Dưới 1024px header không còn chỗ cho mục tài khoản, đặt ở đây. */}
        {AccountLink && (
          <div className="subject-menu__account" onClick={() => setOpen(false)}>
            <Suspense fallback={null}>
              <AccountLink />
            </Suspense>
          </div>
        )}
        <div className="subject-menu__groups">
          {groups.map(({ track, items }) => (
            <section key={track.id} className="subject-menu__group" aria-labelledby={`${panelId}-${track.id}`}>
              <h2 id={`${panelId}-${track.id}`} className="subject-menu__track">
                {track.label}
              </h2>
              <ul className="subject-menu__list">
                {items.map((o) => {
                  const s = o.subject;
                  const glyph = (
                    <span className="subject-menu__glyph" aria-hidden="true">
                      {s.glyph}
                    </span>
                  );
                  if (!o.open) {
                    return (
                      <li key={s.id}>
                        <div className="subject-menu__item is-soon">
                          <span className="subject-menu__no">{padNo(o.no)}</span>
                          {glyph}
                          <span className="subject-menu__text">
                            <span className="subject-menu__name">{s.title}</span>
                            <span className="subject-menu__meta">Sắp có</span>
                          </span>
                        </div>
                      </li>
                    );
                  }
                  const done = getDone(s.id).size;
                  const pct = Math.round((Math.min(done, o.topicCount) / o.topicCount) * 100);
                  const current = pathname === `/hoc/${s.id}` || pathname.startsWith(`/hoc/${s.id}/`);
                  return (
                    <li key={s.id}>
                      <Link
                        to={`/hoc/${s.id}`}
                        className={current ? 'subject-menu__item is-current' : 'subject-menu__item'}
                        aria-current={current ? 'page' : undefined}
                      >
                        <span className="subject-menu__no">{padNo(o.no)}</span>
                        {glyph}
                        <span className="subject-menu__text">
                          <span className="subject-menu__name">{s.title}</span>
                          <span className="subject-menu__meta">
                            {o.topicCount} chủ đề · {pct}%
                            <span className="subject-menu__bar" aria-hidden="true">
                              <span style={{ width: `${pct}%` }} />
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
