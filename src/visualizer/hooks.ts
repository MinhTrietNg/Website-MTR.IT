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

/**
 * Đánh dấu khung cuộn còn nội dung khuất ở mép nào bằng thuộc tính `data-more`
 * ("t": trên, "b": dưới, "l": trái, "r": phải) để CSS làm mờ mép đó.
 *
 * Ghi thẳng vào DOM nên không gây render lại. Tính lại khi khung cuộn, khi đổi
 * kích thước và khi nội dung bên trong thay đổi (đổi bước, đổi cỡ ô).
 *
 * Parameters
 * ----------
 * ref : phần tử gốc chứa các khung cuộn.
 * selector : bộ chọn CSS của các khung cuộn cần theo dõi.
 */
export function useScrollHints(ref: RefObject<HTMLElement | null>, selector: string): void {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const mark = () => {
      for (const el of root.querySelectorAll<HTMLElement>(selector)) {
        const more: string[] = [];
        if (el.scrollTop > 2) more.push('t');
        if (el.scrollHeight - el.clientHeight - el.scrollTop > 2) more.push('b');
        if (el.scrollLeft > 2) more.push('l');
        if (el.scrollWidth - el.clientWidth - el.scrollLeft > 2) more.push('r');
        const value = more.join(' ');
        if ((el.dataset.more ?? '') === value) continue;
        if (value) el.dataset.more = value;
        else delete el.dataset.more;
      }
    };
    mark();
    root.addEventListener('scroll', mark, { capture: true, passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(mark);
    ro?.observe(root);
    const mo = new MutationObserver(mark);
    mo.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    });
    return () => {
      root.removeEventListener('scroll', mark, { capture: true });
      ro?.disconnect();
      mo.disconnect();
    };
  }, [ref, selector]);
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
