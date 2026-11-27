import { useEffect, useState, type RefObject } from 'react';

/**
 * Tiện ích môi trường cho các khung 3D. File này KHÔNG import three để
 * có thể dùng ở bundle chính mà không kéo theo thư viện 3D.
 */

/** Giới hạn mật độ điểm ảnh dùng chung cho mọi canvas 3D (≤ 1.75 để nhẹ GPU). */
export const SCENE_DPR: [number, number] = [1, 1.75];

let webglCache: boolean | null = null;

/** Kiểm tra trình duyệt có tạo được ngữ cảnh WebGL hay không (có cache). */
export function hasWebGL(): boolean {
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement('canvas');
    const ctx =
      canvas.getContext('webgl2') ?? canvas.getContext('webgl') ?? null;
    webglCache = ctx !== null;
    if (ctx && 'getExtension' in ctx) {
      ctx.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    webglCache = false;
  }
  return webglCache;
}

/** Bảng màu cho cảnh 3D, đọc từ biến CSS trong tokens.css. */
export interface ScenePalette {
  bg: string;
  edge: string;
  node: string;
  active: string;
  frontier: string;
  visited: string;
  done: string;
  accent2: string;
  text: string;
  muted: string;
}

const TOKEN_KEYS: Record<keyof ScenePalette, string> = {
  bg: '--scene-bg',
  edge: '--border-strong',
  node: '--viz-default',
  active: '--viz-active',
  frontier: '--viz-frontier',
  visited: '--viz-visited',
  done: '--viz-done',
  accent2: '--accent-2',
  text: '--text',
  muted: '--text-muted',
};

/** Đọc màu từ tokens; giá trị rỗng sẽ được three hiểu là đen nên có kiểm tra. */
export function readScenePalette(): ScenePalette {
  const style = getComputedStyle(document.documentElement);
  const entries = Object.entries(TOKEN_KEYS).map(([key, cssVar]) => {
    const v = style.getPropertyValue(cssVar).trim();
    return [key, v || 'gray'];
  });
  return Object.fromEntries(entries) as ScenePalette;
}

/** Theo dõi `prefers-reduced-motion: reduce`. */
export function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/** Phần tử có đang nằm trong viewport hay không (để tạm dừng vòng render). */
export function useInView(ref: RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { rootMargin: '80px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}
