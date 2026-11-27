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

  // Đích cuộn đã đặt gần nhất: so sánh với đích chứ không với scrollTop đang trượt dở.
  const goal = useRef<number | null>(null);
  const settle = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  // Đưa dòng đang chạy về khoảng 1/3 trên của khung. Chỉ đặt scrollTop của chính khung
  // code (không scrollIntoView nên không kéo trang theo); vị trí tính bằng rect nên
  // đúng cả khi đang trượt dở hoặc bấm nhanh liên tiếp.
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const nums = lineKey.split(',').map(Number);
    const els = nums
      .map((k) => box.querySelector<HTMLElement>(`[data-line="${k}"]`))
      .filter((e): e is HTMLElement => e !== null);
    if (els.length === 0) return;
    const br = box.getBoundingClientRect();
    const rects = els.map((e) => e.getBoundingClientRect());
    const top = Math.min(...rects.map((r) => r.top)) - br.top + box.scrollTop;
    const firstBottom = rects[0].bottom - br.top + box.scrollTop;
    const spanBottom = Math.max(...rects.map((r) => r.bottom)) - br.top + box.scrollTop;
    const h = box.clientHeight;
    const margin = Math.min(40, h / 5);
    // Nhiều dòng sáng: giữ cả cụm trong khung nếu vừa, không thì ưu tiên dòng đầu.
    const span = spanBottom - top;
    const fits = span <= h - 16;
    const bottom = fits ? spanBottom : firstBottom;
    const m = fits ? Math.min(margin, (h - span) / 2) : margin;
    const viewTop = goal.current ?? box.scrollTop;
    if (top >= viewTop + m && bottom <= viewTop + h - m) return;
    // Lần cuộn trước còn đang trượt (bấm dồn): nhảy thẳng để không lệch đích.
    const busy = goal.current !== null && Math.abs(box.scrollTop - goal.current) > 1;
    const max = box.scrollHeight - h;
    const want = fits ? top - Math.max(8, (h - span) / 3) : top - h / 3;
    const target = Math.max(0, Math.min(max, Math.round(want)));
    goal.current = target;
    const smooth = !reducedMotion && !busy && document.visibilityState === 'visible';
    window.clearTimeout(settle.current);
    if (smooth) {
      box.scrollTo({ top: target, behavior: 'smooth' });
      // Bảo đảm trạng thái cuối đúng nếu cuộn mượt bị bóp (tab nền, bấm dồn). Hẹn giờ giữ
      // qua các bước sau (không bị huỷ khi bước kế tiếp thấy dòng đã nằm trong đích).
      settle.current = window.setTimeout(() => {
        if (goal.current === target && Math.abs(box.scrollTop - target) > 1) box.scrollTop = target;
      }, 400);
      return;
    }
    box.scrollTop = target;
  }, [lineKey, reducedMotion]);

  // Người dùng tự cuộn khung code thì bỏ đích cũ.
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const onUser = () => {
      goal.current = null;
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
