/**
 * Tách định dạng nội dòng của chuỗi nội dung thành token.
 *
 * Đây là nguồn duy nhất của cú pháp nội dòng: `InlineText` dựng giao diện từ đây và
 * `scripts/check-math.mjs` nạp đúng file này để kiểm nội dung, nên hai bên không
 * thể hiểu cú pháp khác nhau.
 *
 * Cú pháp:
 * - `` `code` ``: code nguyên văn, bên trong không xét gì thêm.
 * - `$...$`: công thức LaTeX nội dòng; bên trong `\$` là dấu đô-la của TeX.
 * - `\$`: dấu đô-la thật trong văn bản.
 * - `**...**`: in đậm; cụm đậm được bao cả code và công thức.
 *
 * Lượt 1 quét trái sang phải, lấy dạng bắt đầu sớm nhất trong ba dạng code, công
 * thức, `\$`. Lượt 2 ghép cặp `**` trên dãy token đã tách.
 */

/** Token lá: văn bản, code nội dòng hoặc công thức. */
export type InlineLeaf =
  | { kind: 'text'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'math'; value: string };

/** Token sau lượt 2: lá hoặc một cụm đậm chứa các lá. */
export type InlineToken = InlineLeaf | { kind: 'strong'; children: InlineLeaf[] };

/** Chỗ sai cú pháp mà giao diện vẫn hiện nguyên văn; checker báo LỖI. */
export interface InlineIssues {
  /** Có dấu `$` mở mà không đóng được công thức. */
  unclosedDollar: boolean;
  /** Số dấu `**` lẻ: dấu cuối không có cặp. */
  oddBold: boolean;
  /** Có cụm đậm chỉ gồm công thức (ví dụ `**$x$**`). */
  boldOnlyMath: boolean;
  /** Có cụm đậm rỗng (`****`). */
  emptyBold: boolean;
}

export interface InlineParse {
  tokens: InlineToken[];
  issues: InlineIssues;
}

/** Code, công thức (nội dung khác rỗng, cho phép `\x` bên trong) và `\$`. */
const LEAF_RE = /`([^`]*)`|\$((?:\\[\s\S]|[^$\\])+?)\$|\\\$/g;

type Raw = InlineLeaf | { kind: 'bold' };

function pass1(text: string): { raw: Raw[]; unclosedDollar: boolean } {
  const raw: Raw[] = [];
  let unclosedDollar = false;
  const pushText = (s: string) => {
    if (!s) return;
    if (s.includes('$')) unclosedDollar = true;
    const parts = s.split('**');
    parts.forEach((p, i) => {
      if (i > 0) raw.push({ kind: 'bold' });
      if (p) raw.push({ kind: 'text', value: p });
    });
  };
  LEAF_RE.lastIndex = 0;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = LEAF_RE.exec(text)) !== null) {
    pushText(text.slice(last, m.index));
    if (m[1] !== undefined) raw.push({ kind: 'code', value: m[1] });
    else if (m[2] !== undefined) raw.push({ kind: 'math', value: m[2] });
    else raw.push({ kind: 'text', value: '$' });
    last = LEAF_RE.lastIndex;
  }
  pushText(text.slice(last));
  return { raw, unclosedDollar };
}

/** Gộp các token văn bản liền nhau cho gọn. */
function merge(leaves: InlineLeaf[]): InlineLeaf[] {
  const out: InlineLeaf[] = [];
  for (const l of leaves) {
    const prev = out[out.length - 1];
    if (l.kind === 'text' && prev?.kind === 'text') prev.value += l.value;
    else out.push({ ...l });
  }
  return out;
}

/** Tách chuỗi nội dung thành token và báo chỗ sai cú pháp. */
export function tokenizeInline(text: string): InlineParse {
  const { raw, unclosedDollar } = pass1(text ?? '');
  const markers = raw.filter((r) => r.kind === 'bold').length;
  const oddBold = markers % 2 === 1;
  // Dấu ** cuối cùng không có cặp thì hiện nguyên văn.
  let lastOdd = -1;
  if (oddBold) for (let i = raw.length - 1; i >= 0; i--) if (raw[i].kind === 'bold') {
    lastOdd = i;
    break;
  }

  const tokens: InlineToken[] = [];
  let plain: InlineLeaf[] = [];
  let bold: InlineLeaf[] | null = null;
  let boldOnlyMath = false;
  let emptyBold = false;
  const flushPlain = () => {
    tokens.push(...merge(plain));
    plain = [];
  };
  raw.forEach((r, i) => {
    if (r.kind === 'bold' && i !== lastOdd) {
      if (bold === null) {
        flushPlain();
        bold = [];
      } else {
        const children = merge(bold);
        const visible = children.filter((c) => c.kind !== 'text' || c.value.trim());
        if (visible.length === 0) emptyBold = true;
        else if (visible.every((c) => c.kind === 'math')) boldOnlyMath = true;
        tokens.push({ kind: 'strong', children });
        bold = null;
      }
      return;
    }
    const leaf: InlineLeaf = r.kind === 'bold' ? { kind: 'text', value: '**' } : r;
    if (bold !== null) (bold as InlineLeaf[]).push(leaf);
    else plain.push(leaf);
  });
  flushPlain();
  return { tokens, issues: { unclosedDollar, oddBold, boldOnlyMath, emptyBold } };
}

/**
 * Số ký tự hiển thị của một công thức, theo thuật toán sáu bước của bản chuẩn
 * trình bày (mục 3B): bỏ tên lệnh bao (`\mathit`, `\left`...), bỏ khoảng cách,
 * mỗi lệnh còn lại tính 1, bỏ ngoặc nhọn, `^`, `_`, `&` và khoảng trắng.
 */
export function displayLength(tex: string): number {
  let n = 0;
  const s = tex
    .replace(/\\(begin|end)\{[^}]*\}/g, '')
    .replace(/\\(mathit|operatorname|left|right|bigl|bigr|Bigl|Bigr)(?![A-Za-z])/g, '')
    .replace(/\\\\|\\[,;! ]/g, '')
    .replace(/\\[{}_$]/g, () => {
      n++;
      return '';
    })
    .replace(/\\[A-Za-z]+/g, () => {
      n++;
      return '';
    })
    .replace(/[{}^_&\s]/g, '');
  return n + s.length;
}

/** Các đoạn công thức nội dòng của một chuỗi, theo thứ tự xuất hiện. */
export function inlineMath(text: string): string[] {
  const out: string[] = [];
  for (const t of tokenizeInline(text).tokens) {
    if (t.kind === 'math') out.push(t.value);
    else if (t.kind === 'strong')
      for (const c of t.children) if (c.kind === 'math') out.push(c.value);
  }
  return out;
}
