import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Vị trí cuộn đã lưu theo `location.key` (sống trong phiên làm việc). */
const positions = new Map<string, number>();

/** Số khung hình tối đa chờ trang (lazy) đủ cao để khôi phục vị trí. */
const RESTORE_FRAMES = 60;

/** Cuộn tức thì, bỏ qua `scroll-behavior: smooth` của trang. */
export function jumpTo(top: number): void {
  window.scrollTo({ top, left: 0, behavior: 'instant' as ScrollBehavior });
}

/** Chiều cao header dính, đọc từ token `--header-h`. */
function headerHeight(): number {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--header-h');
  return parseFloat(v) || 0;
}

/** Nếu đã cuộn qua `el` thì đưa `el` về sát dưới header; chưa qua thì giữ nguyên. */
export function keepBelowHeader(el: HTMLElement): void {
  const top = el.getBoundingClientRect().top + window.scrollY - headerHeight();
  if (window.scrollY > top) jumpTo(top);
}

/**
 * Quản lý cuộn cho toàn site (đặt một lần trong layout):
 * - PUSH/REPLACE sang đường dẫn khác: về đầu trang;
 * - đổi query trong cùng đường dẫn (đổi tab): không cuộn;
 * - Back/Forward (POP): khôi phục vị trí đã lưu của mục lịch sử đó.
 */
export function useScrollManager(): void {
  const location = useLocation();
  const navType = useNavigationType();
  const prevPath = useRef(location.pathname);
  // Khoá của mục lịch sử đang hiển thị, đổi ngay trong layout effect để sự kiện cuộn
  // (luôn đến sau lần commit) không ghi nhầm vào mục cũ.
  const keyRef = useRef(location.key);

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    // Lưu khi cuộn, và chốt lại khi bấm (trước khi link điều hướng).
    const save = () => positions.set(keyRef.current, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    document.addEventListener('click', save, true);
    return () => {
      window.removeEventListener('scroll', save);
      document.removeEventListener('click', save, true);
    };
  }, []);

  useLayoutEffect(() => {
    keyRef.current = location.key;
    const pathChanged = prevPath.current !== location.pathname;
    prevPath.current = location.pathname;

    const target = navType === 'POP' ? positions.get(location.key) : undefined;
    // POP chưa có vị trí lưu (gõ URL, sửa hash) được xử lý như điều hướng mới.
    if (target !== undefined) {
      // Trang lazy có thể chưa đủ cao: thử lại tới khi cuộn được tới đích.
      let frame = 0;
      let tries = 0;
      const restore = () => {
        jumpTo(target);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (Math.abs(window.scrollY - target) > 1 && max < target && ++tries < RESTORE_FRAMES) {
          frame = requestAnimationFrame(restore);
        }
      };
      restore();
      return () => cancelAnimationFrame(frame);
    }
    if (pathChanged) jumpTo(0);
  }, [location.key, location.pathname, navType]);
}
