import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Vị trí cuộn đã lưu theo `location.key` (sống trong phiên làm việc). */
const positions = new Map<string, number>();

/** Thời gian tối đa (ms) giữ vị trí khi khôi phục, chờ trang nạp lười. */
const RESTORE_MS = 1000;
/** Đứng đúng đích, chiều cao không đổi trong chừng này ms thì coi như xong. */
const RESTORE_STABLE_MS = 300;
/** Chu kỳ kiểm tra (ms); dùng hẹn giờ thay rAF để vẫn chạy khi khung chưa vẽ. */
const RESTORE_TICK_MS = 16;

/**
 * Khoá lưu vị trí của một mục lịch sử. Mục do router tạo có `key` riêng; mục tạo ngoài
 * router (trang nạp đầu, gõ/sửa hash) đều mang chung `key` "default", nên ghép thêm
 * đường dẫn để mục hash mới không nhận nhầm vị trí của trang đầu.
 */
function entryKey(key: string, pathname: string): string {
  return key === 'default' ? `default:${pathname}` : key;
}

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
  const keyRef = useRef(entryKey(location.key, location.pathname));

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
    keyRef.current = entryKey(location.key, location.pathname);
    const pathChanged = prevPath.current !== location.pathname;
    prevPath.current = location.pathname;

    // Chế độ một màn hình (useAppMode, chạy trước ở component con) đã ghim về 0.
    const locked = document.documentElement.classList.contains('is-app-mode');
    const target = navType === 'POP' && !locked ? positions.get(keyRef.current) : undefined;
    // POP chưa có vị trí lưu (gõ URL, sửa hash) được xử lý như điều hướng mới.
    if (target !== undefined) {
      // Trang lazy có thể chưa đủ cao, và nội dung nạp muộn phía trên làm trình duyệt
      // dời vị trí (scroll anchoring): giữ đích tới khi đứng yên vài khung hình liền.
      // Người dùng tự cuộn/bấm phím thì dừng ngay.
      let timer = 0;
      const start = performance.now();
      let stableSince = start;
      let lastHeight = -1;
      const stop = () => {
        window.clearTimeout(timer);
        window.removeEventListener('wheel', stop);
        window.removeEventListener('touchstart', stop);
        window.removeEventListener('keydown', stop);
      };
      const restore = () => {
        if (Math.abs(window.scrollY - target) > 1) jumpTo(target);
        const now = performance.now();
        const height = document.documentElement.scrollHeight;
        if (Math.abs(window.scrollY - target) > 1 || height !== lastHeight) stableSince = now;
        lastHeight = height;
        if (now - stableSince < RESTORE_STABLE_MS && now - start < RESTORE_MS) {
          timer = window.setTimeout(restore, RESTORE_TICK_MS);
        } else stop();
      };
      window.addEventListener('wheel', stop, { passive: true });
      window.addEventListener('touchstart', stop, { passive: true });
      window.addEventListener('keydown', stop);
      restore();
      return stop;
    }
    if (pathChanged) jumpTo(0);
  }, [location.key, location.pathname, navType]);
}
