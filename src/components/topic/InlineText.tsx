import type { ReactNode } from 'react';
import './InlineText.css';

/** Tách định dạng nội dòng `code` và **đậm** thành node React an toàn. */
export function parseInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*(.+?)\*\*/g;
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      out.push(
        <code key={key++} className="topic-inline-code">
          {m[1]}
        </code>,
      );
    } else if (m[2] !== undefined) {
      out.push(
        <strong key={key++} className="topic-inline-strong">
          {parseInline(m[2])}
        </strong>,
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function InlineText({ text }: { text: string }) {
  return <>{parseInline(text ?? '')}</>;
}
