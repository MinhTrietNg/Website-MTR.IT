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
  /** Màu viền "đã thăm" (đậm hơn màu tô ở chế độ sáng). */
  visitedLine: string;
  /** Đỉnh / cột chưa xét trong cảnh 3D: nền sáng cần đậm hơn --viz-default. */
  nodeStrong: string;
  /** Cạnh trong cảnh 3D: nét 1px trên nền sáng cần màu đậm hơn --border-strong. */
  edgeStrong: string;
  /** Nền cảnh là màu sáng (chế độ sáng): cảnh 3D đổi cách hòa trộn quầng sáng. */
  light: boolean;
}

type PaletteColorKey = Exclude<keyof ScenePalette, 'light' | 'nodeStrong' | 'edgeStrong'>;

const TOKEN_KEYS: Record<PaletteColorKey, string> = {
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
  visitedLine: '--viz-visited-line',
};

/** Độ chói tương đối của màu hex (#rgb hoặc #rrggbb); không đọc được thì trả null. */
function hexLuminance(hex: string): number | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Đọc màu từ tokens; giá trị rỗng sẽ được three hiểu là đen nên có kiểm tra. */
export function readScenePalette(): ScenePalette {
  const style = getComputedStyle(document.documentElement);
  const read = (cssVar: string) => style.getPropertyValue(cssVar).trim();
  const colors = Object.fromEntries(
    Object.entries(TOKEN_KEYS).map(([key, cssVar]) => [key, read(cssVar) || 'gray']),
  ) as Record<PaletteColorKey, string>;
  // Token viền chưa có thì dùng màu tô.
  if (!read('--viz-visited-line')) colors.visitedLine = colors.visited;
  const lum = hexLuminance(colors.bg);
  const light = lum !== null && lum > 0.4;
  return {
    ...colors,
    light,
    nodeStrong: light ? mixHex(colors.node, colors.text, 0.4) : colors.node,
    edgeStrong: light ? colors.muted : colors.edge,
  };
}

/** Trộn hai màu hex theo tỉ lệ t (0 → a, 1 → b); đọc không được thì giữ a. */
function mixHex(a: string, b: string, t: number): string {
  const parse = (hex: string): number[] | null => {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return null;
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  };
  const pa = parse(a);
  const pb = parse(b);
  if (!pa || !pb) return a;
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Số đếm tăng mỗi khi chế độ màu đổi: thuộc tính `data-theme` trên `<html>`
 * hoặc `prefers-color-scheme` của hệ điều hành. Đưa vào dependency của
 * `readScenePalette()` để cảnh 3D đọc lại token mà không cần tải lại trang.
 */
export function useThemeVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const bump = () => setVersion((v) => v + 1);
    const root = document.documentElement;
    let last = root.getAttribute('data-theme');
    const observer =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver(() => {
            const next = root.getAttribute('data-theme');
            if (next === last) return;
            last = next;
            bump();
          });
    observer?.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    mql?.addEventListener('change', bump);
    return () => {
      observer?.disconnect();
      mql?.removeEventListener('change', bump);
    };
  }, []);
  return version;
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
