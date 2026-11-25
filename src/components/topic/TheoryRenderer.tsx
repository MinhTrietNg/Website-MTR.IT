import { useState } from 'react';
import type { Block, TheorySection } from '@/content/types';
import InlineText from './InlineText';
import './TheoryRenderer.css';

const CALLOUT_TITLE: Record<'tip' | 'warn' | 'info', string> = {
  tip: 'Mẹo',
  warn: 'Cẩn thận',
  info: 'Ghi chú',
};

/** Bảng có tô sáng hàng/cột khi trỏ, cuộn ngang trong khung khi hẹp. */
function TheoryTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  const [hot, setHot] = useState<{ r: number; c: number } | null>(null);
  const cols = Math.max(headers.length, ...rows.map((r) => r.length));
  return (
    <div className="topic-table" tabIndex={0} role="region" aria-label="Bảng">
      <table className="topic-table__table" onMouseLeave={() => setHot(null)}>
        {headers.length > 0 && (
          <thead>
            <tr>
              {Array.from({ length: cols }, (_, c) => (
                <th
                  key={c}
                  scope="col"
                  className={hot?.c === c ? 'is-col' : undefined}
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
                  className={hot?.c === c ? 'is-col' : undefined}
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

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'p':
      return (
        <p className="topic-theory__p">
          <InlineText text={block.text} />
        </p>
      );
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
    default:
      return null;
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
