import { Fragment, type ReactNode } from 'react';
import { displayLength, tokenizeInline, type InlineLeaf } from '@/content/inline-tokens';
import { renderTex } from '@/lib/math';
import './InlineText.css';

/**
 * Số ký tự tối đa của một mảnh code nội dòng không được gãy (khoảng 290px ở cỡ
 * 0.88em, vừa cột chữ và khung tóm tắt ở màn 375px).
 */
const CODE_PART_MAX = 36;
/** Code ngắn tới mức này luôn giữ nguyên một khối, không tách (ví dụ `b |= b << w`). */
const CODE_WHOLE_MAX = 24;
/**
 * Chỗ được ngắt dòng trong code nội dòng: dấu cách sau dấu phẩy, dấu chấm phẩy
 * và sau dấu gán (`=`, `+=`, `%=`…), không ngắt sau `==`, `!=`, `<=`, `>=`.
 */
const CODE_BREAK = /(?<=[,;]|(?:^|[^=!<>])=) /;
/**
 * Chỗ ngắt dự phòng của code ngắn: thêm dấu cách sau dấu so sánh (`!=`, `<=`,
 * `<`…). Chỉ dùng khi code nằm trong ô bảng chữ ở màn hẹp (xem InlineText.css).
 */
const CODE_BREAK_SOFT = /(?<=[,;=<>]) /;

/**
 * Tách code nội dòng thành các mảnh chỉ được ngắt dòng giữa hai mảnh, ví dụ
 * `dp[c] = max(dp[c], dp[c - w] + v)` thành "dp[c] =", "max(dp[c]," và
 * "dp[c - w] + v)". Trả về `null` khi có mảnh quá dài: khi đó cho gãy tự do để
 * không tràn khung.
 */
function splitCode(value: string): string[] | null {
  if (value.length <= CODE_WHOLE_MAX) {
    return value.split(new RegExp(CODE_BREAK_SOFT.source, 'g'));
  }
  const parts = value.split(new RegExp(CODE_BREAK.source, 'g'));
  return parts.every((p) => p.length <= CODE_PART_MAX) ? parts : null;
}

function CodeParts({ parts }: { parts: string[] }): ReactNode {
  return parts.map((p, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="topic-inline-code__part">{p}</span>
    </Fragment>
  ));
}

function InlineCode({ value }: { value: string }): ReactNode {
  const parts = splitCode(value);
  if (!parts) return <code className="topic-inline-code">{value}</code>;
  if (parts.length === 1) return <code className="topic-inline-code is-short">{value}</code>;
  if (value.length <= CODE_WHOLE_MAX) {
    // Code ngắn: giữ một khối trong câu văn; chỉ ô bảng hẹp mới cho ngắt giữa các mảnh.
    return (
      <code className="topic-inline-code is-short is-soft">
        <CodeParts parts={parts} />
      </code>
    );
  }
  return (
    <code className="topic-inline-code is-split">
      <CodeParts parts={parts} />
    </code>
  );
}

/** Ngưỡng ký tự hiển thị: công thức ngắn hơn giữ trên một dòng (khoảng 190px). */
const SHORT_MATH = 20;

function Leaf({ leaf }: { leaf: InlineLeaf }): ReactNode {
  switch (leaf.kind) {
    case 'text':
      return leaf.value;
    case 'code':
      // Không gãy giữa biểu thức: chỉ ngắt sau dấu phẩy, dấu gán (xem splitCode).
      return <InlineCode value={leaf.value} />;
    case 'math':
      // Công thức ngắn không gãy dòng giữa chừng (ví dụ "c <" ở cuối dòng, "w[i]" ở
      // dòng sau); công thức dài cho KaTeX ngắt sau dấu quan hệ để không tràn.
      return (
        <span
          className={
            displayLength(leaf.value) <= SHORT_MATH
              ? 'topic-inline-math is-short'
              : 'topic-inline-math'
          }
          dangerouslySetInnerHTML={{ __html: renderTex(leaf.value) }}
        />
      );
    default: {
      const unhandled: never = leaf;
      return unhandled;
    }
  }
}

/**
 * Dựng định dạng nội dòng của chuỗi nội dung: `code`, $công thức$, \$ và **đậm**.
 * Cú pháp nằm ở `src/content/inline-tokens.ts`. Không export: file chỉ export
 * component để Vite Fast Refresh thay nóng được.
 */
function parseInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let run: InlineLeaf[] = [];
  const flush = () => {
    if (run.length) out.push(<Fragment key={out.length}>{renderLeaves(run)}</Fragment>);
    run = [];
  };
  for (const t of tokenizeInline(text).tokens) {
    if (t.kind === 'strong') {
      flush();
      out.push(
        <strong key={out.length} className="topic-inline-strong">
          {renderLeaves(t.children)}
        </strong>,
      );
    } else run.push(t);
  }
  flush();
  return out;
}

/** Từ cuối (kèm dấu cách) của đoạn văn bản đứng ngay trước code. */
const LAST_WORD = /\S+ $/;

/**
 * Code dài được tách thành nhiều mảnh (lớp `is-split`) mà mảnh đầu đủ ngắn để
 * gắn với từ đứng trước. Mảnh đầu dài hơn CODE_WHOLE_MAX ký tự (khoảng 200px)
 * thì không gắn: từ cộng mảnh có thể rộng hơn khung callout ở màn 375px (308px),
 * ví dụ "Dùng priority_queue<pair<long long,int>," rộng 343px.
 */
function shouldGlue(value: string): boolean {
  if (value.length <= CODE_WHOLE_MAX) return false;
  const parts = splitCode(value);
  return parts !== null && parts.length > 1 && (parts[0]?.length ?? 0) <= CODE_WHOLE_MAX;
}

/** Ngoặc mở đứng ngay trước và dấu câu, ngoặc đóng đứng ngay sau công thức. */
const OPEN_BEFORE = /[([{"“]+$/;
const CLOSE_AFTER = /^[)\]}.,;:!?"”]+/;

/**
 * Dựng dãy lá; ngoặc và dấu câu sát công thức được gói chung với công thức để
 * trình duyệt không ngắt dòng giữa "(" và công thức hay giữa công thức và ",".
 */
function renderLeaves(leaves: InlineLeaf[]): ReactNode[] {
  const items = leaves.map((l) => ({ ...l }));
  const out: ReactNode[] = [];
  items.forEach((leaf, i) => {
    if (leaf.kind === 'code' && shouldGlue(leaf.value)) {
      // Code dài phải gãy: gắn từ đứng trước với mảnh đầu để mảnh ngắn như
      // "inv[i] =" không nằm một mình trên một dòng.
      const prev = items[i - 1];
      const word = prev?.kind === 'text' ? LAST_WORD.exec(prev.value)?.[0] : undefined;
      if (prev && word) {
        prev.value = prev.value.slice(0, -word.length);
        out.pop();
        if (prev.value) out.push(<Leaf key={`${i - 1}t`} leaf={prev} />);
        out.push(
          <span key={i} className="topic-code-glue">
            {word}
            <Leaf leaf={leaf} />
          </span>,
        );
        return;
      }
    }
    if (leaf.kind !== 'math') {
      if (leaf.value) out.push(<Leaf key={i} leaf={leaf} />);
      return;
    }
    const prev = items[i - 1];
    const next = items[i + 1];
    let pre = '';
    let post = '';
    if (prev?.kind === 'text') {
      pre = OPEN_BEFORE.exec(prev.value)?.[0] ?? '';
      if (pre) {
        prev.value = prev.value.slice(0, -pre.length);
        // Phần văn bản trước đã đẩy vào out: thay bằng bản đã cắt.
        out.pop();
        if (prev.value) out.push(<Leaf key={`${i - 1}t`} leaf={prev} />);
      }
    }
    if (next?.kind === 'text') {
      post = CLOSE_AFTER.exec(next.value)?.[0] ?? '';
      if (post) next.value = next.value.slice(post.length);
    }
    const math = <Leaf key={pre || post ? undefined : i} leaf={leaf} />;
    out.push(
      pre || post ? (
        <span key={i} className="topic-math-glue">
          {pre}
          {math}
          {post}
        </span>
      ) : (
        math
      ),
    );
  });
  return out;
}

export default function InlineText({ text }: { text: string }) {
  return <>{parseInline(text ?? '')}</>;
}
