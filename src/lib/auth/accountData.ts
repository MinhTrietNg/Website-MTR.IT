/**
 * Dữ liệu học gắn với tài khoản và phép hợp nhất với dữ liệu cục bộ.
 *
 * Mọi hàm ở đây là hàm thuần: không đọc hay ghi bộ lưu trữ, không sửa đầu vào.
 * Chưa có đồng bộ thật; phép hợp nhất chuẩn bị cho lúc nối dịch vụ.
 */
import type { Collection, StoredRecord } from '@/lib/store/types';

/** Phiên bản định dạng dữ liệu tài khoản. */
export const ACCOUNT_DATA_VERSION = 1;

/**
 * Ảnh chụp dữ liệu học của một người.
 *
 * `progress` giống `src/lib/progress.ts`: mỗi môn một danh sách mã chủ đề đã
 * xong. `mistakes` (sổ lỗi) và `reviews` (lịch ôn) là các bộ bản ghi có
 * `updatedAt` và bia mộ khi xóa, cùng định dạng với `src/lib/store`.
 */
export interface AccountData<M = unknown, R = unknown> {
  version: typeof ACCOUNT_DATA_VERSION;
  progress: Readonly<Record<string, readonly string[]>>;
  mistakes: Collection<M>;
  reviews: Collection<R>;
}

/** Số bản ghi lấy từ mỗi bên khi hợp nhất, để báo lại cho người học. */
export interface MergeReport {
  /** Bản ghi chỉ có ở một bên, được giữ nguyên. */
  onlyLocal: number;
  onlyAccount: number;
  /** Bản ghi có ở cả hai bên với nội dung khác nhau. */
  conflicts: number;
}

/** Dữ liệu rỗng. */
export function emptyAccountData<M = unknown, R = unknown>(): AccountData<M, R> {
  return { version: ACCOUNT_DATA_VERSION, progress: {}, mistakes: {}, reviews: {} };
}

/**
 * Chọn bản thắng khi cùng một mã có ở hai bên.
 *
 * Bản có `updatedAt` lớn hơn thắng. Bằng nhau thì so `clientId`, rồi tới
 * nội dung JSON, để kết quả không phụ thuộc thứ tự hai đối số.
 */
export function newerRecord<T>(a: StoredRecord<T>, b: StoredRecord<T>): StoredRecord<T> {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  // Bản ghi lưu hỏng có thể thiếu clientId: chuẩn hóa để phép so vẫn giao hoán.
  const ca = String(a.clientId ?? '');
  const cb = String(b.clientId ?? '');
  if (ca !== cb) return ca > cb ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

function sameRecord<T>(a: StoredRecord<T>, b: StoredRecord<T>): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Hợp nhất hai bộ bản ghi theo mã.
 *
 * Parameters
 * ----------
 * local, account : Collection<T>
 *     Bản trên máy và bản của tài khoản.
 * report : MergeReport
 *     Bộ đếm được cộng dồn.
 *
 * Returns
 * -------
 * Collection<T>
 *     Có mọi mã của cả hai bên. Mã trùng lấy bản mới hơn (`newerRecord`), kể
 *     cả khi bản mới hơn là bia mộ: xóa sau khi sửa là ý định của người học.
 */
export function mergeCollections<T>(
  local: Collection<T>,
  account: Collection<T>,
  report: MergeReport,
): Collection<T> {
  const out: Record<string, StoredRecord<T>> = Object.create(null) as Record<
    string,
    StoredRecord<T>
  >;
  const ids = new Set([...Object.keys(local), ...Object.keys(account)]);
  for (const id of [...ids].sort()) {
    const a = Object.hasOwn(local, id) ? local[id] : undefined;
    const b = Object.hasOwn(account, id) ? account[id] : undefined;
    if (a && b) {
      if (!sameRecord(a, b)) report.conflicts += 1;
      out[id] = newerRecord(a, b);
    } else if (a) {
      report.onlyLocal += 1;
      out[id] = a;
    } else if (b) {
      report.onlyAccount += 1;
      out[id] = b;
    }
  }
  return out;
}

/**
 * Hợp nhất tiến độ: hợp các chủ đề đã xong của từng môn.
 *
 * Tiến độ chỉ lưu tập mã đã xong, không có thời điểm, nên không có xung đột:
 * một chủ đề đã xong ở bất kỳ bên nào thì vẫn là đã xong.
 */
export function mergeProgress(
  local: AccountData['progress'],
  account: AccountData['progress'],
): Record<string, string[]> {
  const out = Object.create(null) as Record<string, string[]>;
  const subjects = new Set([...Object.keys(local), ...Object.keys(account)]);
  for (const subject of [...subjects].sort()) {
    const done = new Set([
      ...(Object.hasOwn(local, subject) ? local[subject] : []),
      ...(Object.hasOwn(account, subject) ? account[subject] : []),
    ]);
    out[subject] = [...done].sort();
  }
  return out;
}

/**
 * Hợp nhất dữ liệu cục bộ với dữ liệu tài khoản.
 *
 * Parameters
 * ----------
 * local : AccountData
 *     Dữ liệu đang có trên trình duyệt.
 * account : AccountData
 *     Dữ liệu đã lưu cho tài khoản.
 *
 * Returns
 * -------
 * { data: AccountData; report: MergeReport }
 *     Không mất mục nào của bên nào; bản ghi trùng mã lấy bản mới hơn. Kết
 *     quả giống nhau khi đổi chỗ hai đối số (trừ bộ đếm `onlyLocal` và
 *     `onlyAccount` đổi chỗ cho nhau).
 */
export function mergeAccountData<M, R>(
  local: AccountData<M, R>,
  account: AccountData<M, R>,
): { data: AccountData<M, R>; report: MergeReport } {
  const report: MergeReport = { onlyLocal: 0, onlyAccount: 0, conflicts: 0 };
  const data: AccountData<M, R> = {
    version: ACCOUNT_DATA_VERSION,
    progress: mergeProgress(local.progress, account.progress),
    mistakes: mergeCollections(local.mistakes, account.mistakes, report),
    reviews: mergeCollections(local.reviews, account.reviews, report),
  };
  return { data, report };
}
