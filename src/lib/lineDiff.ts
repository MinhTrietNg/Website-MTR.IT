/**
 * So sánh hai đoạn code theo dòng bằng dãy con chung dài nhất (LCS).
 * Dùng ở trang bài thi để hiện phần thay đổi giữa lời giải hai subtask.
 */

export type DiffKind = 'same' | 'add' | 'del';

export interface DiffLine {
  kind: DiffKind;
  text: string;
}

/** Tách văn bản thành các dòng, bỏ dòng trống cuối và ký tự `\r`. */
export function splitLines(source: string): string[] {
  const trimmed = source.replace(/\r/g, '').replace(/\n+$/, '');
  return trimmed === '' ? [] : trimmed.split('\n');
}

/**
 * Diff theo dòng từ `before` sang `after`. Dòng bỏ đi đứng trước dòng thêm vào
 * tại cùng chỗ khác biệt. Bảng LCS O(n·m), đủ cho code vài trăm dòng.
 */
export function lineDiff(before: string, after: string): DiffLine[] {
  const a = splitLines(before);
  const b = splitLines(after);
  const n = a.length;
  const m = b.length;
  // lcs[i][j] = độ dài LCS của a[i..] và b[j..].
  const lcs: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] =
        a[i] === b[j]
          ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i] });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      out.push({ kind: 'del', text: a[i++] });
    } else {
      out.push({ kind: 'add', text: b[j++] });
    }
  }
  while (i < n) out.push({ kind: 'del', text: a[i++] });
  while (j < m) out.push({ kind: 'add', text: b[j++] });
  return out;
}

/** Số dòng thêm và bỏ của một diff. */
export function diffStats(diff: DiffLine[]): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const d of diff) {
    if (d.kind === 'add') added++;
    else if (d.kind === 'del') removed++;
  }
  return { added, removed };
}
