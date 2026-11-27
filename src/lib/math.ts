import katex from 'katex';
import 'katex/dist/katex-swap.min.css';
import 'katex/contrib/copy-tex';
import '@/styles/math.css';
import { keepBracketsTogether } from './katex-nobreak';

/**
 * Dựng công thức LaTeX thành HTML bằng KaTeX, có bộ nhớ đệm theo chuỗi TeX.
 *
 * Output gồm HTML để hiển thị và MathML để trình đọc màn hình đọc được. Công thức
 * sai không làm hỏng trang: KaTeX hiện nguyên văn TeX trong `.katex-error`; khi
 * phát triển, phần tử này có viền đỏ (xem `math.css`) và console in lý do.
 * Công thức nội dòng không được ngắt dòng bên trong ngoặc (xem `katex-nobreak.ts`).
 */
const cache = new Map<string, string>();
const CACHE_MAX = 2000;
const warned = new Set<string>();

export function renderTex(tex: string, displayMode = false): string {
  const key = (displayMode ? 'D' : 'I') + tex;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const raw = katex.renderToString(tex, {
    displayMode,
    output: 'htmlAndMathml',
    throwOnError: false,
    strict: import.meta.env.DEV ? 'warn' : 'ignore',
  });
  const html = displayMode ? raw : keepBracketsTogether(raw);
  if (import.meta.env.DEV && html.includes('katex-error') && !warned.has(tex)) {
    warned.add(tex);
    let reason = '';
    try {
      katex.renderToString(tex, { displayMode, throwOnError: true });
    } catch (e) {
      reason = e instanceof Error ? e.message : String(e);
    }
    console.warn(`[toán] KaTeX không dựng được ${JSON.stringify(tex)}: ${reason}`);
  }
  if (cache.size >= CACHE_MAX) cache.clear();
  cache.set(key, html);
  return html;
}
