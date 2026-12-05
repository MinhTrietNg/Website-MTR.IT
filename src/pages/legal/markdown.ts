// Bộ chuyển markdown tối thiểu cho ba văn bản trong src/content/legal.
// Chỉ hiểu đúng các cấu trúc mà ba văn bản dùng: đề mục (#, ##, ###), đoạn văn,
// danh sách gạch đầu dòng và danh sách đánh số, chữ đậm, chữ nghiêng, mã nội dòng
// và liên kết. Không sinh HTML thô: kết quả là cây dữ liệu để React tự hiển thị,
// nên văn bản không thể chèn thẻ hay script vào trang.

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; children: Inline[] }
  | { kind: 'em'; children: Inline[] }
  | { kind: 'code'; text: string }
  | { kind: 'link'; href: string; children: Inline[] };

export type Block =
  | {
      kind: 'heading';
      level: 1 | 2 | 3;
      id: string;
      text: string;
      children: Inline[];
    }
  | { kind: 'paragraph'; children: Inline[] }
  | { kind: 'list'; ordered: boolean; items: Inline[][] };

/** Mã neo từ tiêu đề tiếng Việt: bỏ dấu, chữ thường, nối bằng gạch ngang. */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Chữ thuần của một dãy inline (dùng cho mã neo và mục lục). */
export function plainText(nodes: Inline[]): string {
  return nodes
    .map((n) => (n.kind === 'text' || n.kind === 'code' ? n.text : plainText(n.children)))
    .join('');
}

const INLINE_RE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*?)\*/g;

/**
 * Liên kết được phép: `http:`, `https:`, `mailto:`, neo `#` và đường dẫn tương đối.
 * Đường dẫn bắt đầu bằng `//` trỏ sang máy khác nên không tính là tương đối.
 */
export function isSafeHref(href: string): boolean {
  if (href.startsWith('//')) return false;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(href);
  return !scheme || ['http', 'https', 'mailto'].includes(scheme[1].toLowerCase());
}

/** Tách một dòng văn bản thành các phần inline. Ngoặc vuông không kèm (url) giữ nguyên. */
export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  const push = (text: string) => {
    if (!text) return;
    const prev = out[out.length - 1];
    if (prev && prev.kind === 'text') prev.text += text;
    else out.push({ kind: 'text', text });
  };
  for (const m of src.matchAll(INLINE_RE)) {
    const at = m.index ?? 0;
    push(src.slice(last, at));
    if (m[1] !== undefined) out.push({ kind: 'strong', children: parseInline(m[1]) });
    else if (m[2] !== undefined) out.push({ kind: 'code', text: m[2] });
    else if (m[3] !== undefined) {
      const children = parseInline(m[3]);
      if (isSafeHref(m[4])) out.push({ kind: 'link', href: m[4], children });
      else {
        // Giao thức khác (javascript:, data:, …): chỉ giữ chữ, không tạo liên kết.
        for (const c of children) {
          if (c.kind === 'text') push(c.text);
          else out.push(c);
        }
      }
    } else out.push({ kind: 'em', children: parseInline(m[5]) });
    last = at + m[0].length;
  }
  push(src.slice(last));
  return out;
}

const HEADING_RE = /^(#{1,3})\s+(.*)$/;
const BULLET_RE = /^[-*]\s+(.*)$/;
const ORDERED_RE = /^\d+\.\s+(.*)$/;

/** Chuyển cả văn bản thành danh sách khối. Mã neo trùng được thêm hậu tố -2, -3. */
export function parseMarkdown(src: string): Block[] {
  const blocks: Block[] = [];
  const seen = new Map<string, number>();
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length) blocks.push({ kind: 'paragraph', children: parseInline(para.join(' ')) });
    para = [];
  };
  const flushList = () => {
    if (list) {
      blocks.push({
        kind: 'list',
        ordered: list.ordered,
        items: list.items.map((t) => parseInline(t)),
      });
    }
    list = null;
  };

  for (const raw of src.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }
    const h = HEADING_RE.exec(line);
    if (h) {
      flushPara();
      flushList();
      const children = parseInline(h[2].trim());
      const text = plainText(children);
      const base = slugify(text) || 'muc';
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      const level = h[1].length as 1 | 2 | 3;
      blocks.push({
        kind: 'heading',
        level,
        id: n > 1 ? `${base}-${n}` : base,
        text,
        children,
      });
      continue;
    }
    const b = BULLET_RE.exec(line);
    const o = b ? null : ORDERED_RE.exec(line);
    if (b || o) {
      flushPara();
      const ordered = Boolean(o);
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((b ?? o)![1]);
      continue;
    }
    // Dòng thường ngay sau mục danh sách (không có dòng trống) là phần nối của mục đó.
    if (list) {
      const items: string[] = list.items;
      items[items.length - 1] += ` ${line}`;
      continue;
    }
    para.push(line);
  }
  flushPara();
  flushList();
  return blocks;
}
