import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { CSSProperties } from 'react';
import { tokenizeCode, type Token } from '@/lib/cppHighlight';

export interface CodePanelProps {
  code: string;
  /** Dòng đang chạy (đánh số từ 1), có thể nhiều dòng. */
  line: number | number[];
  reducedMotion: boolean;
}

/** Số khoảng trắng đầu dòng (tab tính 4). */
function indentOf(raw: string): number {
  let n = 0;
  for (const ch of raw) {
    if (ch === ' ') n += 1;
    else if (ch === '\t') n += 4;
    else break;
  }
  return n;
}

/** Thời gian cuộn mượt (ms), đủ ngắn để kết thúc trước lần đo 250ms. */
const SCROLL_MS = 160;

/**
 * Đo vị trí thật của các dòng sáng trong khung. `ok` khi đã nằm trọn trong khung với
 * lề; `target` là scrollTop cần đặt. Trả về null nếu khung chưa có layout.
 */
function measureLine(box: HTMLElement, key: string): { ok: boolean; target: number } | null {
  const h = box.clientHeight;
  if (h <= 0) return null;
  const els = key
    .split(',')
    .map((k) => box.querySelector<HTMLElement>(`[data-line="${k}"]`))
    .filter((e): e is HTMLElement => e !== null);
  if (els.length === 0) return null;
  const viewTop = box.getBoundingClientRect().top + box.clientTop;
  const rects = els.map((e) => e.getBoundingClientRect());
  const top = Math.min(...rects.map((r) => r.top)) - viewTop;
  const firstBottom = rects[0].bottom - viewTop;
  const spanBottom = Math.max(...rects.map((r) => r.bottom)) - viewTop;
  // Nhiều dòng sáng: giữ cả cụm trong khung nếu vừa, không thì ưu tiên dòng đầu.
  const span = spanBottom - top;
  const fits = span <= h - 8;
  const bottom = fits ? spanBottom : firstBottom;
  const margin = Math.max(4, Math.min(40, h / 5));
  const m = fits ? Math.min(margin, (h - span) / 2) : 4;
  const ok = top >= m && bottom <= h - m;
  const lead = fits ? Math.min((h - span) / 2, Math.max(8, (h - span) / 3)) : h / 3;
  const want = box.scrollTop + top - lead;
  const max = box.scrollHeight - h;
  return { ok, target: Math.max(0, Math.min(max, Math.round(want))) };
}

/**
 * Khung code C++ có số dòng, dòng đang chạy phát sáng. Dòng dài tự xuống
 * dòng với thụt treo nên không bao giờ phải cuộn ngang.
 */
export default function CodePanel({ code, line, reducedMotion }: CodePanelProps) {
  const lines = useMemo(() => {
    const raw = code.split('\n');
    return tokenizeCode(code).map((tokens, i) => {
      const ind = indentOf(raw[i] ?? '');
      // Bỏ khoảng trắng đầu dòng khỏi token đầu, thụt lề bằng CSS.
      let skip = ind;
      const out: Token[] = [];
      for (const t of tokens) {
        if (skip > 0 && /^\s+$/.test(t.text)) {
          const len = t.text.replace(/\t/g, '    ').length;
          if (len <= skip) {
            skip -= len;
            continue;
          }
        }
        if (skip > 0) {
          const trimmed = t.text.replace(/^\s+/, '');
          skip = 0;
          if (trimmed) out.push({ ...t, text: trimmed });
          continue;
        }
        out.push(t);
      }
      return { ind, tokens: out };
    });
  }, [code]);
  const active = useMemo(() => new Set(Array.isArray(line) ? line : [line]), [line]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lineKey = (Array.isArray(line) ? [...line].sort((a, b) => a - b) : [line]).join(',');

  // Dòng đang sáng hiện tại (cho ResizeObserver và hẹn giờ chốt đọc).
  const keyRef = useRef(lineKey);
  const anim = useRef(0);
  const placed = useRef(false);

  // Cuộn ngay (không hiệu ứng) để dòng sáng nằm trọn trong khung; trả về false nếu khung
  // chưa có layout. Mọi phép so đều dùng rect thật, không dùng đích đã lưu.
  const placeNow = (box: HTMLElement): boolean => {
    const m = measureLine(box, keyRef.current);
    if (!m) return false;
    cancelAnimationFrame(anim.current);
    anim.current = 0;
    if (!m.ok) box.scrollTop = m.target;
    placed.current = true;
    return true;
  };

  // Đổi bước: huỷ hoạt ảnh/hẹn giờ cũ, tính lại theo dòng hiện tại.
  useLayoutEffect(() => {
    keyRef.current = lineKey;
    const box = scrollRef.current;
    if (!box) return;
    const m = measureLine(box, lineKey);
    if (!m) return;
    const first = !placed.current;
    placed.current = true;
    if (m.ok) return;
    const instant = first || reducedMotion || document.visibilityState !== 'visible';
    if (instant) {
      box.scrollTop = m.target;
      return;
    }
    const from = box.scrollTop;
    const d = m.target - from;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / SCROLL_MS);
      box.scrollTop = from + d * (1 - (1 - p) ** 3);
      anim.current = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    anim.current = requestAnimationFrame(tick);
    // Chốt: nếu rAF bị bóp thì đặt thẳng theo dòng HIỆN TẠI.
    const settle = window.setTimeout(() => placeNow(box), SCROLL_MS + 40);
    return () => {
      window.clearTimeout(settle);
      cancelAnimationFrame(anim.current);
      anim.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineKey, reducedMotion]);

  // Khung vừa có layout (mount khi ẩn, đổi cỡ, font tải xong): đặt lại ngay.
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (anim.current === 0) placeNow(box);
    });
    ro.observe(box);
    const pre = box.firstElementChild;
    if (pre) ro.observe(pre);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Người dùng tự cuộn khung code thì dừng hoạt ảnh.
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const onUser = () => {
      cancelAnimationFrame(anim.current);
      anim.current = 0;
    };
    box.addEventListener('wheel', onUser, { passive: true });
    box.addEventListener('touchstart', onUser, { passive: true });
    box.addEventListener('pointerdown', onUser);
    box.addEventListener('keydown', onUser);
    return () => {
      box.removeEventListener('wheel', onUser);
      box.removeEventListener('touchstart', onUser);
      box.removeEventListener('pointerdown', onUser);
      box.removeEventListener('keydown', onUser);
    };
  }, []);

  return (
    <section className="viz-code" aria-label="Mã nguồn C++">
      <div className="viz-code__head">
        <span className="viz-code__lang">C++</span>
        <span className="viz-code__meta">{lines.length} dòng</span>
      </div>
      <div className="viz-code__scroll" ref={scrollRef} tabIndex={0} aria-label="Mã nguồn, cuộn để xem thêm">
        <pre className="viz-code__pre">
          <code>
            {lines.map(({ ind, tokens }, i) => {
              const n = i + 1;
              const on = active.has(n);
              return (
                <div
                  key={n}
                  data-line={n}
                  className={`viz-code__line${on ? ' viz-code__line--active' : ''}`}
                  aria-current={on ? 'step' : undefined}
                  style={{ '--ind': `${ind}ch` } as CSSProperties}
                >
                  <span className="viz-code__num" aria-hidden="true">
                    {n}
                  </span>
                  <span className="viz-code__text">
                    {tokens.length === 0
                      ? ' '
                      : tokens.map((t, j) => (
                          <span key={j} className={`viz-tok viz-tok--${t.kind}`}>
                            {t.text}
                          </span>
                        ))}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </section>
  );
}
