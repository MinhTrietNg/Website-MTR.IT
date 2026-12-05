/**
 * Chế độ sáng/tối. Lựa chọn lưu ở localStorage (khóa `mtr.theme`); script nội tuyến
 * trong index.html đã đặt `data-theme` trước khi vẽ, hook này giữ đồng bộ về sau.
 * `<html data-theme>` luôn là chế độ đã giải ("light" | "dark"). Mỗi lần đổi phát sự
 * kiện `mtr:themechange` trên window để phần vẽ bằng canvas/WebGL đọc lại màu.
 */
import { useCallback, useEffect, useState } from 'react';

export type ThemeChoice = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_KEY = 'mtr.theme';
export const THEME_EVENT = 'mtr:themechange';
const DARK_QUERY = '(prefers-color-scheme: dark)';
/** Màu thanh trình duyệt, khớp --bg của từng chế độ. */
const META_COLOR: Record<ResolvedTheme, string> = { light: '#f4f5f2', dark: '#0e1217' };

function readChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {
    // Chế độ riêng tư hoặc bị chặn lưu trữ: theo máy.
  }
  return 'system';
}

function systemTheme(): ResolvedTheme {
  return typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches
    ? 'dark'
    : 'light';
}

function resolve(choice: ThemeChoice): ResolvedTheme {
  return choice === 'system' ? systemTheme() : choice;
}

/** Ghi chế độ lên `<html>` và meta theme-color. */
function apply(choice: ThemeChoice, resolved: ResolvedTheme): void {
  const root = document.documentElement;
  const changed = root.getAttribute('data-theme') !== resolved;
  root.setAttribute('data-theme', resolved);
  // Theo máy: trả hai thẻ meta về màu theo media; chọn tay: cả hai lấy màu đã chọn.
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const media = m.getAttribute('media') ?? '';
    const own: ResolvedTheme = media.includes('dark') ? 'dark' : 'light';
    m.content = META_COLOR[choice === 'system' ? own : resolved];
  });
  if (changed) {
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { theme: resolved } }));
  }
}

export interface ThemeState {
  /** Lựa chọn của người dùng. */
  choice: ThemeChoice;
  /** Chế độ đang hiển thị. */
  resolved: ResolvedTheme;
  setChoice: (choice: ThemeChoice) => void;
}

/** Đọc và đổi chế độ sáng/tối; theo dõi hệ điều hành khi lựa chọn là "system". */
export function useTheme(): ThemeState {
  const [choice, setChoiceState] = useState<ThemeChoice>(readChoice);
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolve(readChoice()));

  useEffect(() => {
    const r = resolve(choice);
    setResolved(r);
    apply(choice, r);
    if (choice !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia(DARK_QUERY);
    const onChange = () => {
      const next = resolve('system');
      setResolved(next);
      apply('system', next);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [choice]);

  // Đồng bộ giữa các tab đang mở.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) setChoiceState(readChoice());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setChoice = useCallback((next: ThemeChoice) => {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Không lưu được thì vẫn đổi trong phiên.
    }
    setChoiceState(next);
  }, []);

  return { choice, resolved, setChoice };
}
