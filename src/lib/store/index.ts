/**
 * Lớp lưu trữ cục bộ dùng chung: kho bản ghi, hợp nhất, lịch ôn, sao lưu.
 *
 * Tiến độ "đã học" của chủ đề vẫn do `src/lib/progress.ts` quản lý.
 */
export type {
  Collection,
  LiveRecord,
  MergeStats,
  RecordMeta,
  StorageLike,
  StoredRecord,
  Tombstone,
  Validator,
} from './types';
export { MemoryStorage, SafeStorage, defaultStorage, type StorageMode } from './storage';
export { CLIENT_ID_KEY, createUuid, getOrCreateClientId, isUuid } from './ids';
export { canonicalJson, compareVersions, diffStats, merge, pickWinner } from './merge';
export {
  COLLECTION_NAMES,
  MISTAKE_KINDS,
  MISTAKE_NOTE_MAX,
  MISTAKE_SOURCES,
  SOLVED_VIA,
  VALIDATORS,
  quizResultId,
  recordQuizAttempt,
  solvedProblemId,
  validateMistake,
  validateQuizResult,
  validateReviewCard,
  validateSolvedProblem,
  type CollectionMap,
  type CollectionName,
  type MistakeEntry,
  type MistakeKind,
  type MistakeSource,
  type QuizResult,
  type ReviewCard,
  type ReviewRef,
  type SolvedProblem,
  type SolvedVia,
} from './collections';
export {
  DAY_MS,
  REVIEW_GRADES,
  REVIEW_LADDER_DAYS,
  dueCards,
  gradeCard,
  newReviewCard,
  schedule,
  type ReviewGrade,
  type ReviewOutcome,
} from './srs';
export {
  LEGACY_LAST_KEY,
  LEGACY_PROGRESS_PREFIX,
  readLegacyProgress,
  type LegacyLastVisit,
  type LegacyProgress,
} from './legacy';
export {
  LocalStore,
  SCHEMA_VERSION,
  STORE_PREFIX,
  StoreSchemaError,
  collectionKey,
  type LocalStoreOptions,
} from './localStore';
export {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  BackupError,
  exportBackup,
  importBackup,
  parseBackup,
  type Backup,
  type BackupCollections,
  type ImportReport,
} from './backup';
