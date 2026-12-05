import { useEffect, useRef } from 'react';

const MAX_SHIFT = 24;

/**
 * Khung đồ thị hero trôi chậm theo cuộn: translateY tối đa 24px, chỉ đổi transform.
 * Tắt khi người dùng chọn giảm chuyển động.
 */
export function useHeroDrift<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const shift = Math.min(MAX_SHIFT, window.scrollY * 0.08);
      el.style.transform = shift > 0 ? `translate3d(0, ${shift.toFixed(1)}px, 0)` : '';
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
      el.style.transform = '';
    };
  }, []);
  return ref;
}
