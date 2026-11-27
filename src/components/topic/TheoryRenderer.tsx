import { useLayoutEffect, useRef, useState } from 'react';
import type { Block, TheorySection } from '@/content/types';
import { renderTex } from '@/lib/math';
import InlineText from './InlineText';
import './TheoryRenderer.css';

const CALLOUT_TITLE: Record<'tip' | 'warn' | 'info', string> = {
  tip: 'Mẹo',
  warn: 'Cẩn thận',
  info: 'Ghi chú',
};

/** Độ dài hiển thị gần đúng của một ô: bỏ dấu định dạng, mỗi lệnh TeX tính 1. */
function cellLength(text: string): number {
  return text
    .replace(/\\[A-Za-z]+/g, 'x')
    .replace(/[`$*{}\\^_\s]/g, '').length;
}

/**
 * Bảng chạy tay: cột là chỉ số, ô là số ngắn. Nhận ra khi bảng có từ 4 cột và mọi
 * ô ngoài cột nhãn đầu tiên dài tối đa 4 ký tự hiển thị.
 */
function isRunTable(cols: number, rows: string[][]): boolean {
  if (cols < 4 || rows.length === 0) return false;
  return rows.every((r) => r.slice(1).every((c) => cellLength(c ?? '') <= 4));
}

/**
 * Cột nhiều chữ nhất của bảng chữ (tổng độ dài hiển thị các ô lớn nhất; bằng
 * nhau thì lấy cột sau). Ở màn hẹp cột này được giữ rộng tối thiểu để lời giải
 * thích không bị ép mỗi dòng một chữ (TheoryRenderer.css).
 */
function proseColumn(cols: number, rows: string[][]): number {
  let best = cols - 1;
  let bestLen = -1;
  for (let c = 0; c < cols; c++) {
    const len = rows.reduce((s, r) => s + cellLength(r[c] ?? ''), 0);
    if (len >= bestLen) {
      best = c;
      bestLen = len;
    }
  }
  return best;
}

/**
 * Bảng chỉ rộng hơn khung tối đa chừng này (px) thì giảm đệm ô để vừa khung,
 * thay vì bắt cuộn ngang vài pixel.
 */
const TIGHT_MAX = 8;

/**
 * Gắn lớp `is-tight` (đệm ô nhỏ hơn) khi bảng tràn khung không quá TIGHT_MAX px.
 * Đo ngay khi dựng và mỗi khi khung hay bảng đổi cỡ (đổi bề rộng màn, font tải
 * xong). Mỗi lần đo bỏ lớp, đo, rồi gắn lại trong cùng một lượt nên cỡ cuối
 * không đổi và ResizeObserver không báo lặp.
 */
function fitTight(box: HTMLDivElement): void {
  box.classList.remove('is-tight', 'is-tight-2');
  const over = () => box.scrollWidth - box.clientWidth;
  const first = over();
  if (first <= 0 || first > TIGHT_MAX) return;
  // Bậc 1: đệm 6px; bậc 2: đệm 4px. Bảng chạy tay (đệm sẵn 8px) đi thẳng bậc 2.
  if (!box.classList.contains('topic-table--run')) {
    box.classList.add('is-tight');
    if (over() <= 0) return;
  }
  box.classList.add('is-tight', 'is-tight-2');
}

/** Bảng có tô sáng hàng/cột khi trỏ, cuộn ngang trong khung khi hẹp. */
function TheoryTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  const [hot, setHot] = useState<{ r: number; c: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const cols = Math.max(headers.length, ...rows.map((r) => r.length));
  const run = isRunTable(cols, rows);
  const prose = run ? -1 : proseColumn(cols, rows);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const table = box?.firstElementChild;
    if (!box || !table) return;
    fitTight(box);
    const ro = new ResizeObserver(() => fitTight(box));
    ro.observe(box);
    ro.observe(table);
    return () => ro.disconnect();
  }, [headers, rows]);
  const cellClass = (c: number) =>
    [hot?.c === c && 'is-col', c === prose && 'is-prose'].filter(Boolean).join(' ') ||
    undefined;
  return (
    <div
      ref={boxRef}
      className={run ? 'topic-table topic-table--run' : 'topic-table'}
      tabIndex={0}
      role="region"
      aria-label="Bảng"
    >
      <table className="topic-table__table" onMouseLeave={() => setHot(null)}>
        {headers.length > 0 && (
          <thead>
            <tr>
              {Array.from({ length: cols }, (_, c) => (
                <th
                  key={c}
                  scope="col"
                  className={cellClass(c)}
                >
                  <InlineText text={headers[c] ?? ''} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className={hot?.r === r ? 'is-row' : undefined}>
              {Array.from({ length: cols }, (_, c) => (
                <td
                  key={c}
                  className={cellClass(c)}
                  onMouseEnter={() => setHot({ r, c })}
                >
                  <InlineText text={row[c] ?? ''} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Công thức đứng riêng: căn giữa trong cột chữ, cuộn ngang trong khung khi hẹp. */
function MathBlock({ tex, caption }: { tex: string; caption?: string }) {
  return (
    <figure className="topic-math-fig">
      <div
        className="topic-math"
        tabIndex={0}
        role="region"
        aria-label={caption || 'Công thức'}
        dangerouslySetInnerHTML={{ __html: renderTex(tex, true) }}
      />
      {caption && <figcaption className="topic-math__caption">{caption}</figcaption>}
    </figure>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'p':
      return (
        <p className="topic-theory__p">
          <InlineText text={block.text} />
        </p>
      );
    case 'math':
      return <MathBlock tex={block.tex} caption={block.caption} />;
    case 'list':
      return (
        <ul className="topic-theory__list">
          {block.items.map((it, i) => (
            <li key={i}>
              <InlineText text={it} />
            </li>
          ))}
        </ul>
      );
    case 'steps':
      return (
        <ol className="topic-theory__steps">
          {block.items.map((it, i) => (
            <li key={i}>
              <span className="topic-theory__step-no" aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <InlineText text={it} />
              </span>
            </li>
          ))}
        </ol>
      );
    case 'callout':
      return (
        <aside className={`topic-callout topic-callout--${block.tone}`}>
          <p className="topic-callout__title">
            {block.title || CALLOUT_TITLE[block.tone]}
          </p>
          <p className="topic-callout__text">
            <InlineText text={block.text} />
          </p>
        </aside>
      );
    case 'table':
      return <TheoryTable headers={block.headers ?? []} rows={block.rows ?? []} />;
    default: {
      // Thêm loại block mới mà quên dựng ở đây thì tsc báo lỗi.
      const unhandled: never = block;
      return unhandled;
    }
  }
}

interface TheoryRendererProps {
  sections: TheorySection[];
}

/** Hiển thị nội dung lý thuyết từ danh sách `Block`. */
export default function TheoryRenderer({ sections }: TheoryRendererProps) {
  return (
    <div className="topic-theory">
      {sections.map((s, i) => (
        <section key={i} className="topic-theory__section">
          {s.heading && <h3 className="topic-theory__heading">{s.heading}</h3>}
          {s.blocks.map((b, j) => (
            <BlockView key={j} block={b} />
          ))}
        </section>
      ))}
    </div>
  );
}
