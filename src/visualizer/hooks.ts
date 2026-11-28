import { useEffect, useState, type RefObject } from 'react';

/** Theo dõi `prefers-reduced-motion: reduce`. */
export function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export interface Size {
  width: number;
  height: number;
}

/**
 * Kích thước khung (clientWidth/clientHeight) của phần tử, cập nhật qua ResizeObserver.
 *
 * Đo ngay trong callback của ResizeObserver (trình duyệt đã gộp theo khung hình),
 * không chờ requestAnimationFrame: tab bị hạn chế vòng vẽ vẫn nhận số đo mới.
 */
export function useElementSize(ref: RefObject<HTMLElement | null>): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setSize((s) => (s.width === w && s.height === h ? s : { width: w, height: h }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}
