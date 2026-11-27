/**
 * Chống ngắt dòng bên trong ngoặc của công thức KaTeX nội dòng.
 *
 * KaTeX chia công thức nội dòng thành các khối `.base`, mỗi khối kết thúc sau một
 * dấu quan hệ hay phép toán hai ngôi ở mức ngoài cùng của cây cú pháp. Ngoặc tròn
 * và ngoặc vuông viết trần (không có `\left`, `\right`) không tạo nhóm, nên phép
 * cộng trong chỉ số vẫn là chỗ ngắt: `\mathit{dp}[k+1]` có thể bị xé thành
 * "dp[k+" ở cuối dòng và "1]" ở đầu dòng sau.
 *
 * Hàm ở đây đọc HTML KaTeX đã dựng, đếm độ sâu ngoặc qua các khối `.base` liên
 * tiếp và gói mọi dãy khối nằm trong cùng một cặp ngoặc vào
 * `<span class="katex-nobreak">` (CSS: `white-space: nowrap`). Khoảng cách giữa
 * các ký hiệu do KaTeX tính không đổi, vì cây cú pháp và các khối giữ nguyên;
 * công thức chỉ còn ngắt được sau dấu quan hệ, phép hai ngôi ở mức ngoài ngoặc.
 *
 * Module không import gì để `scripts/check-math.mjs` nạp được bằng esbuild.
 */

const HTML_OPEN = '<span class="katex-html" aria-hidden="true">';
const BASE_OPEN = '<span class="base">';
const HTML_CLOSE = '</span></span>';

/**
 * Ký hiệu ngoặc: lớp `mopen`, `mclose` ở mọi mức. KaTeX gộp các ngoặc liền nhau
 * vào một span (`])`), nên đếm theo số ký tự; ngoặc cỡ lớn (`\bigl(`) có thẻ con
 * nên phần chữ trống, tính là một.
 */
const DELIM = /<span class="(mopen|mclose)(?: [^"]*)?"[^>]*>([^<]*)/g;

/** Độ sâu ngoặc thay đổi bao nhiêu qua một khối `.base`. */
function depthDelta(base: string): number {
  let d = 0;
  for (const m of base.matchAll(DELIM)) {
    const n = Math.max(1, [...(m[2] ?? '')].length);
    d += m[1] === 'mopen' ? n : -n;
  }
  return d;
}

/**
 * Gói các khối `.base` nằm trong cùng cặp ngoặc vào một span không ngắt dòng.
 *
 * Parameters
 * ----------
 * html : string
 *     Kết quả `katex.renderToString` ở chế độ nội dòng.
 *
 * Returns
 * -------
 * string
 *     HTML đã gói; trả nguyên văn khi cấu trúc không như dự kiến (công thức lỗi,
 *     chế độ đứng riêng) hoặc khi không có ngoặc nào vắt qua chỗ ngắt.
 */
export function keepBracketsTogether(html: string): string {
  const start = html.indexOf(HTML_OPEN);
  if (start < 0 || !html.endsWith(HTML_CLOSE)) return html;
  const headEnd = start + HTML_OPEN.length;
  const body = html.slice(headEnd, html.length - HTML_CLOSE.length);
  if (!body.startsWith(BASE_OPEN)) return html;
  const bases = body
    .split(BASE_OPEN)
    .slice(1)
    .map((b) => BASE_OPEN + b);
  if (bases.length < 2) return html;

  const out: string[] = [];
  let run: string[] = [];
  let depth = 0;
  let changed = false;
  const flush = () => {
    if (run.length > 1) {
      out.push(`<span class="katex-nobreak">${run.join('')}</span>`);
      changed = true;
    } else out.push(...run);
    run = [];
  };
  for (const b of bases) {
    run.push(b);
    depth = Math.max(0, depth + depthDelta(b));
    if (depth === 0) flush();
  }
  flush();
  return changed ? html.slice(0, headEnd) + out.join('') + HTML_CLOSE : html;
}

/**
 * Chuỗi chữ của từng mảnh không gãy, dùng cho kiểm thử: mỗi phần tử là phần
 * công thức giữa hai chỗ ngắt dòng liền nhau (bỏ thẻ và khoảng trắng).
 */
export function breakChunks(html: string): string[] {
  return breakChunkHtml(html).map(textOf);
}

/** Dấu cách rộng 0 mà KaTeX chèn trong khối chỉ số. */
const ZWSP = String.fromCharCode(0x200b);

function textOf(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .split(ZWSP)
    .join('')
    .replace(/\s/g, '');
}

/**
 * Bề rộng gần đúng của từng mảnh không gãy, tính theo số ký tự cỡ thường: ký tự
 * chỉ số trên, chỉ số dưới (lớp `mtight`, cỡ 70%) tính 0,7.
 */
export function chunkWidths(html: string): { text: string; width: number }[] {
  return breakChunkHtml(html).map((h) => {
    const text = textOf(h);
    let tight = 0;
    for (const m of h.matchAll(/<span class="[^"]*\bmtight\b[^"]*"[^>]*>([^<]+)</g))
      tight += [...textOf(m[1] ?? '')].length;
    return { text, width: Math.round(([...text].length - 0.3 * tight) * 10) / 10 };
  });
}

/** HTML của từng mảnh không gãy (khối ở mức ngoài cùng của `.katex-html`). */
function breakChunkHtml(html: string): string[] {
  const start = html.indexOf(HTML_OPEN);
  if (start < 0) return [];
  const body = html.slice(start + HTML_OPEN.length, html.length - HTML_CLOSE.length);
  const chunks: string[] = [];
  // Mỗi khối ở mức ngoài cùng (base hoặc katex-nobreak) là một mảnh không gãy.
  let i = 0;
  while (i < body.length) {
    if (!body.startsWith('<span', i)) break;
    let depth = 0;
    let j = i;
    const tag = /<\/?span\b[^>]*>/g;
    tag.lastIndex = i;
    let m: RegExpExecArray | null;
    while ((m = tag.exec(body)) !== null) {
      depth += m[0].startsWith('</') ? -1 : 1;
      j = tag.lastIndex;
      if (depth === 0) break;
    }
    chunks.push(body.slice(i, j));
    i = j;
  }
  return chunks;
}
