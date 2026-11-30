/**
 * Hợp nhất hai bộ sưu tập theo từng bản ghi (last-writer-wins).
 *
 * Thứ tự toàn phần trên các phiên bản của cùng một bản ghi:
 * `updatedAt` lớn hơn thắng; hòa thì `clientId` lớn hơn (so chuỗi) thắng;
 * vẫn hòa thì so dạng JSON chuẩn hóa. Vì vậy `merge` giao hoán, kết hợp và
 * lũy đẳng. Xóa mềm chỉ là một phiên bản khác của bản ghi.
 */
import type { Collection, MergeStats, StoredRecord } from './types';

/**
 * Chuỗi JSON với khóa đối tượng đã sắp xếp; bỏ thuộc tính `undefined`.
 *
 * Parameters
 * ----------
 * value : unknown
 *     Giá trị kiểu JSON.
 */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    const parts = Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`);
    return `{${parts.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function cmpStr(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * So hai phiên bản của cùng một bản ghi.
 *
 * Returns
 * -------
 * int
 *     Dương nếu `a` thắng, âm nếu `b` thắng, 0 nếu giống hệt nhau.
 */
export function compareVersions<T>(a: StoredRecord<T>, b: StoredRecord<T>): number {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? 1 : -1;
  const byClient = cmpStr(a.clientId, b.clientId);
  if (byClient !== 0) return byClient;
  return cmpStr(canonicalJson(a), canonicalJson(b));
}

/** Phiên bản thắng giữa hai phiên bản của cùng một bản ghi. */
export function pickWinner<T>(a: StoredRecord<T>, b: StoredRecord<T>): StoredRecord<T> {
  return compareVersions(a, b) >= 0 ? a : b;
}

function own<T>(c: Collection<T>, id: string): StoredRecord<T> | undefined {
  return Object.hasOwn(c, id) ? c[id] : undefined;
}

/**
 * Hợp nhất hai bộ sưu tập; hàm thuần, không sửa đầu vào.
 *
 * Parameters
 * ----------
 * local, remote : Collection
 *     Hai bản của cùng một bộ sưu tập.
 *
 * Returns
 * -------
 * Collection
 *     Hợp các id; mỗi id lấy phiên bản thắng. Khóa sắp theo id để tất định.
 */
export function merge<T>(local: Collection<T>, remote: Collection<T>): Collection<T> {
  const ids = [...new Set([...Object.keys(local), ...Object.keys(remote)])].sort();
  const entries: Array<[string, StoredRecord<T>]> = [];
  for (const id of ids) {
    const a = own(local, id);
    const b = own(remote, id);
    const winner = a && b ? pickWinner(a, b) : (a ?? b);
    if (winner) entries.push([id, winner]);
  }
  // fromEntries tạo thuộc tính riêng, kể cả với id như "__proto__".
  return Object.fromEntries(entries);
}

/**
 * Đếm thay đổi giữa bộ sưu tập trước và sau khi hợp nhất.
 *
 * Parameters
 * ----------
 * before, after : Collection
 *     `after` phải chứa mọi id của `before` (đúng với kết quả `merge`).
 */
export function diffStats<T>(before: Collection<T>, after: Collection<T>): MergeStats {
  const stats: MergeStats = { added: 0, updated: 0, unchanged: 0 };
  for (const id of Object.keys(after)) {
    const prev = own(before, id);
    const next = own(after, id);
    if (!prev) stats.added += 1;
    else if (next && canonicalJson(prev) !== canonicalJson(next)) stats.updated += 1;
    else stats.unchanged += 1;
  }
  return stats;
}
