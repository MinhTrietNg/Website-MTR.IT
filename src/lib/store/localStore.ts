/**
 * Kho khóa–bản ghi cục bộ có phiên bản lược đồ.
 *
 * Mỗi bộ sưu tập nằm ở một khóa `mtr.store.<tên>` dạng
 * `{"schema": 1, "records": {id: bản ghi}}`. Mọi thao tác đọc lại từ bộ lưu
 * trữ rồi hợp nhất trước khi ghi, nên tab khác ghi xen giữa cũng không mất.
 */
import { isPlainObject, isRecordId, parseCollection, safeParseJson } from './codec';
import {
  VALIDATORS,
  type CollectionMap,
  type CollectionName,
  type ReviewCard,
} from './collections';
import { createUuid, getOrCreateClientId } from './ids';
import { readLegacyProgress, type LegacyProgress } from './legacy';
import { diffStats, merge } from './merge';
import { dueCards } from './srs';
import { SafeStorage, defaultStorage, type StorageMode } from './storage';
import type {
  Collection,
  LiveRecord,
  MergeStats,
  StorageLike,
  StoredRecord,
  Tombstone,
} from './types';

/** Phiên bản lược đồ hiện tại của tài liệu bộ sưu tập. */
export const SCHEMA_VERSION = 1;

/** Tiền tố khóa của kho; khác `mtr.progress.` để không đụng dữ liệu cũ. */
export const STORE_PREFIX = 'mtr.store.';

/** Khóa lưu một bộ sưu tập. */
export function collectionKey(name: CollectionName): string {
  return `${STORE_PREFIX}${name}`;
}

/** Lỗi khi dữ liệu trên máy do phiên bản mã mới hơn ghi; ghi đè sẽ làm mất dữ liệu. */
export class StoreSchemaError extends Error {
  constructor(name: CollectionName, schema: number) {
    super(`Bộ sưu tập "${name}" có lược đồ ${schema} mới hơn ${SCHEMA_VERSION}; chỉ đọc.`);
    this.name = 'StoreSchemaError';
  }
}

/** Tùy chọn khởi tạo kho. */
export interface LocalStoreOptions {
  /** Bộ lưu trữ; bỏ trống thì dùng `localStorage`, `null` thì chỉ bộ nhớ trong. */
  storage?: StorageLike | null;
  /** Đồng hồ, ms; mặc định `Date.now`. */
  now?: () => number;
  /** Ép `clientId` (test); mặc định đọc hoặc sinh uuid lưu cùng kho. */
  clientId?: string;
}

function own<T>(c: Collection<T>, id: string): StoredRecord<T> | undefined {
  return Object.hasOwn(c, id) ? c[id] : undefined;
}

/**
 * Kho cục bộ cho các bộ sưu tập trong `CollectionMap`.
 *
 * Notes
 * -----
 * `updatedAt` của lần ghi mới luôn lớn hơn phiên bản đang có ít nhất 1 ms, nên
 * thao tác cục bộ không bị phiên bản cũ thắng dù đồng hồ máy lùi.
 */
export class LocalStore {
  readonly clientId: string;
  private readonly storage: SafeStorage;
  private readonly now: () => number;
  private readonly readOnly = new Map<CollectionName, number>();

  constructor(options: LocalStoreOptions = {}) {
    const backing = options.storage === undefined ? defaultStorage() : options.storage;
    this.storage = new SafeStorage(backing);
    this.now = options.now ?? Date.now;
    this.clientId = options.clientId ?? getOrCreateClientId(this.storage);
  }

  /** `persistent` nếu đang ghi được xuống bộ lưu trữ thật, ngược lại `memory`. */
  get mode(): StorageMode {
    return this.storage.mode;
  }

  /**
   * Toàn bộ bộ sưu tập, kể cả bia mộ (dùng để xuất và đồng bộ).
   *
   * Parameters
   * ----------
   * name : CollectionName
   *     Tên bộ sưu tập.
   */
  snapshot<C extends CollectionName>(name: C): Collection<CollectionMap[C]> {
    const key = collectionKey(name);
    const raw = this.storage.getItem(key);
    if (raw === null) return {};
    const doc = safeParseJson(raw);
    const schema = isPlainObject(doc) ? doc.schema : undefined;
    if (!isPlainObject(doc) || typeof schema !== 'number' || !Number.isInteger(schema)) {
      // Tài liệu hỏng: cất bản thô một lần trước khi lần ghi sau đè lên.
      const corruptKey = `${key}.corrupt`;
      if (this.storage.getItem(corruptKey) === null) this.storage.setItem(corruptKey, raw);
      return {};
    }
    if (schema > SCHEMA_VERSION) this.readOnly.set(name, schema);
    return parseCollection(doc.records, VALIDATORS[name]).records;
  }

  /** Dữ liệu của bản ghi còn hiệu lực, hoặc `undefined`. */
  get<C extends CollectionName>(name: C, id: string): CollectionMap[C] | undefined {
    const rec = own(this.snapshot(name), id);
    return rec && !rec.deleted ? rec.data : undefined;
  }

  /** Các bản ghi còn hiệu lực, sắp theo id. */
  list<C extends CollectionName>(name: C): Array<LiveRecord<CollectionMap[C]>> {
    const out: Array<LiveRecord<CollectionMap[C]>> = [];
    for (const rec of Object.values(this.snapshot(name))) {
      if (!rec.deleted) out.push(rec);
    }
    return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  /**
   * Ghi (tạo hoặc thay) một bản ghi.
   *
   * Raises
   * ------
   * TypeError
   *     Id hoặc dữ liệu không hợp lệ (ví dụ ghi chú sổ lỗi quá 2000 ký tự).
   * StoreSchemaError
   *     Bộ sưu tập trên máy có lược đồ mới hơn.
   */
  put<C extends CollectionName>(
    name: C,
    id: string,
    data: CollectionMap[C],
  ): LiveRecord<CollectionMap[C]> {
    if (!isRecordId(id)) throw new TypeError(`Id bản ghi không hợp lệ: ${String(id)}`);
    const valid = VALIDATORS[name](data);
    if (valid === null) throw new TypeError(`Dữ liệu không hợp lệ cho "${name}".`);
    const current = this.snapshot(name);
    const rec: LiveRecord<CollectionMap[C]> = {
      id,
      updatedAt: this.nextTime(own(current, id)),
      clientId: this.clientId,
      deleted: false,
      data: valid,
    };
    this.write(name, merge(current, Object.fromEntries([[id, rec]])));
    return rec;
  }

  /** Tạo bản ghi với id uuid mới. */
  create<C extends CollectionName>(
    name: C,
    data: CollectionMap[C],
  ): LiveRecord<CollectionMap[C]> {
    return this.put(name, createUuid(), data);
  }

  /**
   * Xóa mềm: thay bản ghi bằng bia mộ mang `updatedAt` mới.
   *
   * Returns
   * -------
   * bool
   *     `false` nếu bản ghi không tồn tại hoặc đã xóa.
   */
  remove(name: CollectionName, id: string): boolean {
    const current = this.snapshot(name);
    const prev = own(current, id);
    if (!prev || prev.deleted) return false;
    const tomb: Tombstone = {
      id,
      updatedAt: this.nextTime(prev),
      clientId: this.clientId,
      deleted: true,
      data: null,
    };
    this.write(name, merge(current, Object.fromEntries([[id, tomb]])));
    return true;
  }

  /**
   * Hợp nhất một bộ sưu tập từ nơi khác (bản sao lưu, máy chủ) vào kho.
   *
   * Parameters
   * ----------
   * name : CollectionName
   *     Tên bộ sưu tập.
   * remote : Collection
   *     Bản ghi đã kiểm tra hợp lệ.
   */
  mergeIn<C extends CollectionName>(
    name: C,
    remote: Collection<CollectionMap[C]>,
  ): MergeStats {
    const before = this.snapshot(name);
    const after = merge(before, remote);
    const stats = diffStats(before, after);
    if (stats.added > 0 || stats.updated > 0) this.write(name, after);
    return stats;
  }

  /** Thẻ ôn đã đến hạn tại thời điểm `now` (ms). */
  dueCards(now: number = this.now()): Array<LiveRecord<ReviewCard>> {
    return dueCards(this.snapshot('reviewCards'), now);
  }

  /** Tiến độ cũ của `progress.ts`, chỉ đọc. */
  legacyProgress(): LegacyProgress {
    return readLegacyProgress(this.storage);
  }

  private nextTime(prev: StoredRecord<unknown> | undefined): number {
    const now = this.now();
    return prev ? Math.max(now, prev.updatedAt + 1) : now;
  }

  private write<C extends CollectionName>(
    name: C,
    records: Collection<CollectionMap[C]>,
  ): void {
    const newer = this.readOnly.get(name);
    if (newer !== undefined) throw new StoreSchemaError(name, newer);
    this.storage.setItem(
      collectionKey(name),
      JSON.stringify({ schema: SCHEMA_VERSION, records }),
    );
  }
}
