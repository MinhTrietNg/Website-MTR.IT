/** Đọc phong bì bản ghi và bộ sưu tập từ dữ liệu thô (JSON chưa tin cậy). */
import type { Collection, StoredRecord, Validator } from './types';

/** Độ dài tối đa của id bản ghi. */
export const MAX_ID_LENGTH = 200;

/** Kiểm tra giá trị là đối tượng thường (không phải mảng hay null). */
export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** Id hợp lệ: chuỗi khác rỗng, không quá `MAX_ID_LENGTH` ký tự. */
export function isRecordId(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0 && v.length <= MAX_ID_LENGTH;
}

/** `JSON.parse` không ném lỗi; chuỗi hỏng cho `undefined`. */
export function safeParseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Đọc một bản ghi thô.
 *
 * Parameters
 * ----------
 * id : str
 *     Khóa của bản ghi trong bộ sưu tập; phải trùng `value.id`.
 * value : unknown
 *     Dữ liệu thô.
 * validate : Validator
 *     Bộ kiểm tra phần `data` (bỏ qua với bia mộ).
 *
 * Returns
 * -------
 * StoredRecord | None
 *     `null` nếu không hợp lệ.
 */
export function parseRecord<T>(
  id: string,
  value: unknown,
  validate: Validator<T>,
): StoredRecord<T> | null {
  if (!isPlainObject(value) || !isRecordId(id) || value.id !== id) return null;
  const { updatedAt, clientId, deleted } = value;
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < 0) {
    return null;
  }
  if (typeof clientId !== 'string' || clientId.length === 0) return null;
  if (deleted === true) return { id, updatedAt, clientId, deleted: true, data: null };
  if (deleted !== false) return null;
  const data = validate(value.data);
  if (data === null) return null;
  return { id, updatedAt, clientId, deleted: false, data };
}

/**
 * Đọc một bộ sưu tập thô, loại từng bản ghi hỏng.
 *
 * Returns
 * -------
 * records : Collection
 *     Các bản ghi hợp lệ.
 * rejected : int
 *     Số bản ghi bị loại.
 */
export function parseCollection<T>(
  value: unknown,
  validate: Validator<T>,
): { records: Collection<T>; rejected: number } {
  if (!isPlainObject(value)) return { records: {}, rejected: 0 };
  const entries: Array<[string, StoredRecord<T>]> = [];
  let rejected = 0;
  for (const [id, raw] of Object.entries(value)) {
    const rec = parseRecord(id, raw, validate);
    if (rec) entries.push([id, rec]);
    else rejected += 1;
  }
  return { records: Object.fromEntries(entries), rejected };
}
