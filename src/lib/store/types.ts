/**
 * Kiểu nền của kho lưu trữ cục bộ: giao diện bộ lưu trữ và phong bì bản ghi.
 *
 * Mỗi bản ghi mang `updatedAt` (ms) và `clientId` (uuid của thiết bị ghi) để
 * hợp nhất theo từng bản ghi khi đồng bộ; xóa là xóa mềm (`deleted: true`).
 */

/**
 * Tập con của Web Storage mà kho cần; tiêm được để chạy test trong Node.
 *
 * `window.localStorage` thỏa giao diện này.
 */
export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Siêu dữ liệu chung của mọi bản ghi. */
export interface RecordMeta {
  /** Khóa bản ghi, duy nhất trong bộ sưu tập. */
  id: string;
  /** Thời điểm cập nhật cuối, ms kể từ epoch. */
  updatedAt: number;
  /** uuid của thiết bị ghi lần cuối; dùng để phân xử khi hòa `updatedAt`. */
  clientId: string;
}

/** Bản ghi còn hiệu lực. */
export interface LiveRecord<T> extends RecordMeta {
  deleted: false;
  data: T;
}

/** Bia mộ của bản ghi đã xóa mềm; không giữ dữ liệu cũ. */
export interface Tombstone extends RecordMeta {
  deleted: true;
  data: null;
}

/** Một bản ghi trong kho: còn hiệu lực hoặc đã xóa mềm. */
export type StoredRecord<T> = LiveRecord<T> | Tombstone;

/** Một bộ sưu tập: ánh xạ id → bản ghi (kể cả bia mộ). */
export type Collection<T> = Readonly<Record<string, StoredRecord<T>>>;

/** Hàm kiểm tra dữ liệu thô; trả về giá trị đã chuẩn hóa hoặc `null` nếu không hợp lệ. */
export type Validator<T> = (value: unknown) => T | null;

/** Thống kê một lần hợp nhất vào kho. */
export interface MergeStats {
  /** Số bản ghi mới xuất hiện. */
  added: number;
  /** Số bản ghi bị bản từ nguồn kia thay thế (kể cả bị xóa mềm). */
  updated: number;
  /** Số bản ghi giữ nguyên. */
  unchanged: number;
}
