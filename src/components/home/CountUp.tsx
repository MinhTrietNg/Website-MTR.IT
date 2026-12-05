import { useEffect, useRef } from 'react';

const DURATION = 700;

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/**
 * Số đếm từ 0 lên `value` một lần khi vào màn hình (~700ms, requestAnimationFrame).
 * Lúc nghỉ, DOM luôn chứa đúng giá trị cuối; reduced-motion hoặc thiếu
 * IntersectionObserver thì hiện ngay giá trị cuối.
 */
export default function CountUp({ value }: { value: number | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  const played = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const final = value === null ? '–' : String(value);
    el.textContent = final;
    if (value === null || played.current || reducedMotion()) return;
    if (!('IntersectionObserver' in window)) return;

    let raf = 0;
    const run = () => {
      played.current = true;
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / DURATION);
        const eased = 1 - (1 - p) ** 3;
        el.textContent = p < 1 ? String(Math.round(value * eased)) : final;
        if (p < 1) raf = window.requestAnimationFrame(step);
      };
      raf = window.requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.cancelAnimationFrame(raf);
      el.textContent = final;
    };
  }, [value]);

  return <span ref={ref} className="count-up" />;
}
