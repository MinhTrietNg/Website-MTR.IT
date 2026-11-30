/**
 * Đọc tiến độ cũ do `src/lib/progress.ts` ghi, chỉ để đưa vào bản sao lưu.
 *
 * Không ghi, không đổi định dạng: khóa `mtr.progress.<subjectId>` giữ mảng
 * JSON các topicId đã học; khóa `mtr.last` giữ chủ đề học gần nhất. Hằng số
 * được chép lại thay vì import để không kéo theo React và nội dung bài học.
 */
import type { StorageLike } from './types';

/** Tiền tố khóa tiến độ của `progress.ts`. */
export const LEGACY_PROGRESS_PREFIX = 'mtr.progress.';
/** Khóa chủ đề học gần nhất của `progress.ts`. */
export const LEGACY_LAST_KEY = 'mtr.last';

/** Chủ đề học gần nhất, cùng hình dạng với `LastVisit` của `progress.ts`. */
export interface LegacyLastVisit {
  subjectId: string;
  topicId: string;
  tab?: string;
}

/** Ảnh chụp tiến độ cũ. */
export interface LegacyProgress {
  /** subjectId → danh sách topicId đã học (đã sắp xếp). */
  done: Record<string, string[]>;
  lastVisit: LegacyLastVisit | null;
}

function parseJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

/** Kiểm tra và chuẩn hóa `lastVisit` dạng thô. */
export function parseLegacyLastVisit(value: unknown): LegacyLastVisit | null {
  if (value === null || typeof value !== 'object') return null;
  const o = value as Record<string, unknown>;
  if (typeof o.subjectId !== 'string' || typeof o.topicId !== 'string') return null;
  const out: LegacyLastVisit = { subjectId: o.subjectId, topicId: o.topicId };
  if (typeof o.tab === 'string') out.tab = o.tab;
  return out;
}

/** Danh sách topicId hợp lệ từ giá trị thô; khác mảng thì rỗng (như `progress.ts`). */
export function parseLegacyDone(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids = value.filter((x): x is string => typeof x === 'string');
  return [...new Set(ids)].sort();
}

/**
 * Đọc toàn bộ tiến độ cũ.
 *
 * Parameters
 * ----------
 * storage : StorageLike
 *     Bộ lưu trữ chứa khóa của `progress.ts`.
 *
 * Returns
 * -------
 * LegacyProgress
 *     Không bao giờ ném lỗi; dữ liệu hỏng coi như rỗng.
 */
export function readLegacyProgress(storage: StorageLike): LegacyProgress {
  const keys: string[] = [];
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k !== null && k.startsWith(LEGACY_PROGRESS_PREFIX)) keys.push(k);
    }
  } catch {
    // Không liệt kê được khóa: coi như chưa có tiến độ.
  }
  const entries: Array<[string, string[]]> = [];
  for (const k of keys.sort()) {
    const subjectId = k.slice(LEGACY_PROGRESS_PREFIX.length);
    let raw: string | null = null;
    try {
      raw = storage.getItem(k);
    } catch {
      raw = null;
    }
    const done = parseLegacyDone(parseJson(raw));
    if (subjectId && done.length > 0) entries.push([subjectId, done]);
  }
  let lastRaw: string | null = null;
  try {
    lastRaw = storage.getItem(LEGACY_LAST_KEY);
  } catch {
    lastRaw = null;
  }
  return {
    done: Object.fromEntries(entries),
    lastVisit: parseLegacyLastVisit(parseJson(lastRaw)),
  };
}
