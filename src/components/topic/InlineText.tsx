import type { ReactNode } from 'react';
import './InlineText.css';

/** Ngưỡng ký tự: code nội dòng ngắn hơn giữ trên một dòng. */
const SHORT_CODE = 28;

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
        // Đoạn ngắn không được gãy giữa biểu thức; đoạn dài cho gãy để không tràn khung.
        <code
          key={key++}
          className={
            m[1].length <= SHORT_CODE ? 'topic-inline-code is-short' : 'topic-inline-code'
          }
        >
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
