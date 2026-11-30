import { useEffect, useState } from 'react';
import type { PlaybookPattern } from './practice-types';

/**
 * Bộ nạp Sổ tay ăn điểm: `src/content/playbook/<id>.json` (tên file = id), nạp
 * lười theo mẫu (mỗi tệp một chunk riêng), có cache theo id.
 */
const playbookModules = import.meta.glob<PlaybookPattern>('./playbook/*.json', {
  import: 'default',
});
const patternCache = new Map<string, Promise<PlaybookPattern | null>>();

const pathOf = (id: string): string => `./playbook/${id}.json`;

/**
 * Thứ tự hiển thị có chủ ý sư phạm: bảng tra chung trước, rồi các mẫu theo cỡ
 * $n$ từ nhỏ tới lớn, theo giá trị, theo truy vấn, theo hình dạng đồ thị, các
 * trường hợp đặc biệt, cuối cùng là kỹ năng tự kiểm bằng bản trâu.
 */
export const PLAYBOOK_ORDER: readonly string[] = [
  'bang-n-do-phuc-tap',
  'n-nho-vet-can',
  'chia-doi-tap',
  'n-vua-binh-phuong',
  'gia-tri-nho-mang-dem',
  'gia-tri-lon-n-nho',
  'tong-nho-qhd-theo-tong',
  'khong-co-cap-nhat',
  'truy-van-offline',
  'dap-an-don-dieu',
  'cay-la-duong-thang',
  'do-thi-la-cay',
  'tham-so-bang-1',
  'moi-phan-tu-bang-nhau',
  'viet-trau-doi-chieu',
];

/**
 * Sắp id theo `PLAYBOOK_ORDER`; id không có trong mảng xếp cuối, theo bảng chữ
 * cái để thứ tự luôn ổn định.
 */
export function sortPlaybookIds(ids: readonly string[]): string[] {
  const rank = (id: string): number => {
    const i = PLAYBOOK_ORDER.indexOf(id);
    return i === -1 ? PLAYBOOK_ORDER.length : i;
  };
  return [...ids].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Id các mẫu có trong sổ tay, theo thứ tự hiển thị (không cần nạp). */
export function listPlaybookIds(): string[] {
  return sortPlaybookIds(
    Object.keys(playbookModules).map((p) =>
      p.replace(/^\.\/playbook\//, '').replace(/\.json$/, ''),
    ),
  );
}

/** Sổ tay có mẫu với id này hay không. */
export function hasPlaybookPattern(id: string): boolean {
  return pathOf(id) in playbookModules;
}

/** Mẫu trước và mẫu sau của `id` trong một danh sách id đã sắp. */
export function playbookNeighbors(
  ids: readonly string[],
  id: string,
): { prev: string | null; next: string | null } {
  const i = ids.indexOf(id);
  if (i === -1) return { prev: null, next: null };
  return { prev: ids[i - 1] ?? null, next: ids[i + 1] ?? null };
}

/**
 * Chuẩn hóa chữ để lọc: chữ thường, bỏ dấu tiếng Việt (kể cả "đ"), bỏ ký hiệu
 * công thức `$` và dấu nháy code, gộp khoảng trắng.
 */
export function normalizeSearch(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[$`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Phần chữ của một mẫu dùng để lọc: tên, tóm tắt và các dấu hiệu. */
type Searchable = Pick<PlaybookPattern, 'title' | 'summary' | 'signals'>;

/**
 * Mẫu có khớp chuỗi lọc hay không: mọi từ trong chuỗi lọc phải xuất hiện trong
 * tên, tóm tắt hoặc dấu hiệu; có dấu hay không dấu đều khớp. Chuỗi rỗng khớp
 * mọi mẫu.
 */
export function matchesPlaybookQuery(p: Searchable, query: string): boolean {
  const words = normalizeSearch(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const hay = normalizeSearch([p.title, p.summary, ...p.signals].join(' '));
  return words.every((w) => hay.includes(w));
}

/** Một đoạn biểu thức thành TeX: `log`, `·`, `√X`, `≤`, `≥` sang lệnh TeX. */
function mathToTex(s: string): string {
  return s
    .replace(/\blog\b/g, '\\log ')
    .replace(/√(\{[^}]*\}|\w+)/g, (_, x: string) =>
      x.startsWith('{') ? `\\sqrt${x}` : `\\sqrt{${x}}`,
    )
    .replace(/·/g, '\\cdot ')
    .replace(/≤/g, '\\le ')
    .replace(/≥/g, '\\ge ')
    .replace(/,\s*/g, ',\\ ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Bọc phần lõi của một đoạn biểu thức bằng `$...$`, giữ dấu cách, dấu phẩy ở hai đầu. */
function wrapMath(seg: string): string {
  const m = /^([\s,]*)(.*?)(\s*)$/s.exec(seg);
  if (!m || !m[2]) return seg;
  // Đoạn mở đầu bằng phép toán hai ngôi (sau một lời giải thích): thêm `{}` để
  // KaTeX vẫn chừa khoảng cách hai bên dấu.
  const lead = /^[·+\-*/≤≥=<>]/.test(m[2]) ? '{}' : '';
  return `${m[1]}$${lead}${mathToTex(m[2])}$${m[3]}`;
}

/**
 * Đổi trường `complexity` (biểu thức không bọc `$`, có thể kèm lời giải thích
 * như "O(n · S) thời gian") thành văn bản nội dòng cho `InlineText`: phần biểu
 * thức bọc `$...$` (`log` thành `\log`, `·` thành `\cdot`, `√X` thành
 * `\sqrt{X}`, `≤`/`≥` thành `\le`/`\ge`), còn các từ có từ hai chữ cái trở lên
 * (lời tiếng Việt) để ngoài công thức, vì KaTeX không có số đo cho chữ có dấu.
 */
export function complexityTex(s: string): string {
  const src = s.replace(/\$/g, '').trim();
  let out = '';
  let last = 0;
  for (const m of src.matchAll(/\p{L}{2,}(?:\s+\p{L}{2,})*/gu)) {
    if (m[0] === 'log') continue;
    const at = m.index ?? 0;
    out += wrapMath(src.slice(last, at)) + m[0];
    last = at + m[0].length;
  }
  return out + wrapMath(src.slice(last));
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/** Kiểm dạng tối thiểu để trang không vỡ; kiểm đầy đủ do test nội dung lo. */
function asPattern(doc: unknown): PlaybookPattern | null {
  if (!isObj(doc) || typeof doc.id !== 'string' || typeof doc.title !== 'string')
    return null;
  if (!Array.isArray(doc.signals) || !Array.isArray(doc.idea)) return null;
  if (!Array.isArray(doc.examples) || !Array.isArray(doc.pitfalls)) return null;
  if (!Array.isArray(doc.topics)) return null;
  return doc as unknown as PlaybookPattern;
}

/** Nạp một mẫu; `null` khi không có hoặc sai dạng. */
export function loadPlaybookPattern(id: string): Promise<PlaybookPattern | null> {
  let p = patternCache.get(id);
  if (!p) {
    const loader = playbookModules[pathOf(id)];
    // Lỗi mạng khi nạp chunk: bỏ cache để lần sau thử lại.
    p = loader
      ? loader().then(asPattern, () => {
          patternCache.delete(id);
          return null;
        })
      : Promise.resolve(null);
    patternCache.set(id, p);
  }
  return p;
}

/** Nạp mọi mẫu theo thứ tự hiển thị, bỏ các mẫu nạp lỗi. */
export async function loadAllPlaybook(): Promise<PlaybookPattern[]> {
  const all = await Promise.all(listPlaybookIds().map(loadPlaybookPattern));
  return all.filter((p): p is PlaybookPattern => p !== null);
}

/** Mẫu theo id: `undefined` khi đang nạp, `null` khi không có. */
export function usePlaybookPattern(id: string): PlaybookPattern | null | undefined {
  const [state, setState] = useState<{
    key: string;
    pattern: PlaybookPattern | null;
  } | null>(null);
  useEffect(() => {
    if (!hasPlaybookPattern(id)) return;
    let alive = true;
    void loadPlaybookPattern(id).then((pattern) => {
      if (alive) setState({ key: id, pattern });
    });
    return () => {
      alive = false;
    };
  }, [id]);
  if (!hasPlaybookPattern(id)) return null;
  return state?.key === id ? state.pattern : undefined;
}

/** Mọi mẫu theo thứ tự hiển thị: `undefined` khi đang nạp. */
export function usePlaybookList(): PlaybookPattern[] | undefined {
  const [list, setList] = useState<PlaybookPattern[] | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void loadAllPlaybook().then((all) => {
      if (alive) setList(all);
    });
    return () => {
      alive = false;
    };
  }, []);
  return list;
}
