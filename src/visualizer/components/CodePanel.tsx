import { useEffect, useMemo, useRef } from 'react';
import { tokenizeCode } from '@/lib/cppHighlight';

export interface CodePanelProps {
  code: string;
  /** Dòng đang chạy (đánh số từ 1), có thể nhiều dòng. */
  line: number | number[];
  reducedMotion: boolean;
}

/** Khung code C++ có số dòng và dòng đang chạy phát sáng. */
export default function CodePanel({ code, line, reducedMotion }: CodePanelProps) {
  const lines = useMemo(() => tokenizeCode(code), [code]);
  const active = useMemo(
    () => new Set(Array.isArray(line) ? line : [line]),
    [line],
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const first = Array.isArray(line) ? Math.min(...line) : line;

  // Cuộn dòng đang chạy vào giữa khung, chỉ cuộn trong khung code.
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const el = box.querySelector<HTMLElement>(`[data-line="${first}"]`);
    if (!el) return;
    const target = el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2;
    box.scrollTo({ top: Math.max(0, target), behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [first, reducedMotion]);

  return (
    <div className="viz-code" aria-label="Mã nguồn C++">
      <div className="viz-code__head">
        <span className="viz-code__lang">C++</span>
        <span className="viz-code__hint">Dòng sáng là dòng đang chạy</span>
      </div>
      <div className="viz-code__scroll" ref={scrollRef}>
        <pre className="viz-code__pre">
          <code>
            {lines.map((tokens, i) => {
              const n = i + 1;
              const on = active.has(n);
              return (
                <div
                  key={n}
                  data-line={n}
                  className={`viz-code__line${on ? ' viz-code__line--active' : ''}`}
                  aria-current={on ? 'step' : undefined}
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
    </div>
  );
}
