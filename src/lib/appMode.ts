import { useLayoutEffect, useState } from 'react';
import { jumpTo } from '@/lib/scroll';

/**
 * Ngưỡng đủ chỗ cho khung mô phỏng 440px trong một màn hình
 * (564 = 60 header + 48 thanh tab + 2 x 8 lề + 440). Điện thoại cần 600.
 */
export const APP_MODE_QUERY =
  '(min-width: 768px) and (min-height: 564px), (max-width: 767.98px) and (min-height: 600px)';

const APP_MODE_CLASS = 'is-app-mode';

/**
 * Chế độ một màn hình của tab Mô phỏng: gắn `is-app-mode` lên `<html>` trước khi
 * vẽ (layout effect) khi `enabled` và cửa sổ đủ cao; gỡ khi tắt, đổi cỡ xuống dưới
 * ngưỡng, rời trang hoặc unmount.
 *
 * Parameters
 * ----------
 * enabled : boolean
 *     Đang ở tab Mô phỏng của bài có mô phỏng.
 *
 * Returns
 * -------
 * boolean
 *     `true` khi class đang được gắn (trang bị khoá cuộn).
 */
export function useAppMode(enabled: boolean): boolean {
  const [active, setActive] = useState(false);

  useLayoutEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    const mq = window.matchMedia(APP_MODE_QUERY);
    const apply = () => {
      // Khoá cuộn ở vị trí khác 0 sẽ kẹt nửa trang: luôn về đầu trước khi khoá.
      if (mq.matches) jumpTo(0);
      root.classList.toggle(APP_MODE_CLASS, mq.matches);
      setActive(mq.matches);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => {
      mq.removeEventListener('change', apply);
      root.classList.remove(APP_MODE_CLASS);
    };
  }, [enabled]);

  return enabled && active;
}
