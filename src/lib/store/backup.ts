/**
 * Xuất/nhập toàn bộ dữ liệu học thành một đối tượng JSON có phiên bản.
 *
 * Nhập là hợp nhất từng bản ghi (bản cập nhật sau thắng), không ghi đè mù.
 * Tiến độ cũ của `progress.ts` có trong bản xuất nhưng khi nhập chỉ được trả
 * về cho nơi gọi, không ghi lại vào khóa cũ.
 */
import { isPlainObject, parseCollection, safeParseJson } from './codec';
import { VALIDATORS, type CollectionMap, type CollectionName } from './collections';
import { parseLegacyDone, parseLegacyLastVisit, type LegacyProgress } from './legacy';
import type { LocalStore } from './localStore';
import type { Collection, MergeStats } from './types';

/** Giá trị trường `format` để nhận diện tệp sao lưu. */
export const BACKUP_FORMAT = 'mtr.backup';
/** Phiên bản định dạng tệp sao lưu. */
export const BACKUP_VERSION = 1;

/** Mọi bộ sưu tập, theo tên. */
export type BackupCollections = { [K in CollectionName]: Collection<CollectionMap[K]> };

/** Nội dung tệp sao lưu. */
export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  /** Thời điểm xuất, ms. */
  exportedAt: number;
  /** Thiết bị xuất. */
  clientId: string;
  collections: BackupCollections;
  legacyProgress: LegacyProgress;
}

/** Kết quả một lần nhập. */
export interface ImportReport {
  stats: Record<CollectionName, MergeStats>;
  /** Số bản ghi hỏng bị bỏ qua. */
  rejected: number;
  /** Tiến độ cũ trong tệp; chưa được áp dụng. */
  legacyProgress: LegacyProgress;
}

/** Tệp sao lưu không đọc được. */
export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

/**
 * Xuất toàn bộ dữ liệu, kể cả bia mộ (để xóa cũng lan sang máy nhập).
 *
 * Parameters
 * ----------
 * store : LocalStore
 *     Kho nguồn.
 * now : int, optional
 *     Thời điểm xuất, ms.
 */
export function exportBackup(store: LocalStore, now: number = Date.now()): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now,
    clientId: store.clientId,
    collections: {
      quizResults: store.snapshot('quizResults'),
      mistakes: store.snapshot('mistakes'),
      reviewCards: store.snapshot('reviewCards'),
      solvedProblems: store.snapshot('solvedProblems'),
    },
    legacyProgress: store.legacyProgress(),
  };
}

function parseLegacyProgress(value: unknown): LegacyProgress {
  if (!isPlainObject(value)) return { done: {}, lastVisit: null };
  const done: Array<[string, string[]]> = [];
  if (isPlainObject(value.done)) {
    for (const [subjectId, ids] of Object.entries(value.done)) {
      const list = parseLegacyDone(ids);
      if (subjectId && list.length > 0) done.push([subjectId, list]);
    }
  }
  return {
    done: Object.fromEntries(done.sort(([a], [b]) => (a < b ? -1 : 1))),
    lastVisit: parseLegacyLastVisit(value.lastVisit),
  };
}

function parseOne<C extends CollectionName>(
  name: C,
  value: unknown,
): { records: Collection<CollectionMap[C]>; rejected: number } {
  return parseCollection(value, VALIDATORS[name]);
}

/**
 * Đọc và kiểm tra tệp sao lưu.
 *
 * Parameters
 * ----------
 * input : str or object
 *     Chuỗi JSON hoặc đối tượng đã parse.
 *
 * Returns
 * -------
 * backup : Backup
 *     Chỉ giữ bản ghi hợp lệ.
 * rejected : int
 *     Số bản ghi hỏng bị bỏ.
 *
 * Raises
 * ------
 * BackupError
 *     Không phải tệp sao lưu, hoặc phiên bản mới hơn mã hiện tại.
 */
export function parseBackup(input: unknown): { backup: Backup; rejected: number } {
  const value = typeof input === 'string' ? safeParseJson(input) : input;
  if (!isPlainObject(value) || value.format !== BACKUP_FORMAT) {
    throw new BackupError('Không phải tệp sao lưu MTR.IT.');
  }
  const { version } = value;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new BackupError('Thiếu phiên bản tệp sao lưu.');
  }
  if (version > BACKUP_VERSION) {
    throw new BackupError(`Tệp sao lưu phiên bản ${version} mới hơn ${BACKUP_VERSION}.`);
  }
  // Thiếu hẳn phần dữ liệu thì coi là tệp rỗng; có mà sai kiểu thì là tệp hỏng.
  if (value.collections !== undefined && !isPlainObject(value.collections)) {
    throw new BackupError('Tệp sao lưu sai cấu trúc.');
  }
  const raw = isPlainObject(value.collections) ? value.collections : {};
  const quiz = parseOne('quizResults', raw.quizResults);
  const mistakes = parseOne('mistakes', raw.mistakes);
  const cards = parseOne('reviewCards', raw.reviewCards);
  // Tệp sao lưu cũ chưa có bộ này: `undefined` được đọc thành bộ rỗng.
  const solved = parseOne('solvedProblems', raw.solvedProblems);
  const exportedAt = value.exportedAt;
  return {
    backup: {
      format: BACKUP_FORMAT,
      version,
      exportedAt: typeof exportedAt === 'number' && Number.isFinite(exportedAt) ? exportedAt : 0,
      clientId: typeof value.clientId === 'string' ? value.clientId : '',
      collections: {
        quizResults: quiz.records,
        mistakes: mistakes.records,
        reviewCards: cards.records,
        solvedProblems: solved.records,
      },
      legacyProgress: parseLegacyProgress(value.legacyProgress),
    },
    rejected: quiz.rejected + mistakes.rejected + cards.rejected + solved.rejected,
  };
}

/**
 * Nhập tệp sao lưu bằng cách hợp nhất vào kho.
 *
 * Parameters
 * ----------
 * store : LocalStore
 *     Kho đích.
 * input : str or object
 *     Tệp sao lưu.
 *
 * Raises
 * ------
 * BackupError
 *     Như `parseBackup`.
 */
export function importBackup(store: LocalStore, input: unknown): ImportReport {
  const { backup, rejected } = parseBackup(input);
  const c = backup.collections;
  const stats: Record<CollectionName, MergeStats> = {
    quizResults: store.mergeIn('quizResults', c.quizResults),
    mistakes: store.mergeIn('mistakes', c.mistakes),
    reviewCards: store.mergeIn('reviewCards', c.reviewCards),
    solvedProblems: store.mergeIn('solvedProblems', c.solvedProblems),
  };
  return { stats, rejected, legacyProgress: backup.legacyProgress };
}
