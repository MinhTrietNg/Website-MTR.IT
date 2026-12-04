/**
 * Các bộ sưu tập có kiểu: kết quả câu hỏi cuối bài, sổ lỗi, thẻ ôn cách quãng,
 * bài luyện đã qua.
 *
 * Mỗi bộ có một hàm kiểm tra dữ liệu thô (từ localStorage hoặc tệp sao lưu)
 * để dữ liệu hỏng bị loại từng bản ghi thay vì làm hỏng cả bộ.
 */
import type { Validator } from './types';

/* ---------- Kết quả câu hỏi cuối bài ---------- */

/** Kết quả câu hỏi cuối bài của một chủ đề. Id bản ghi: `quizResultId(...)`. */
export interface QuizResult {
  subjectId: string;
  topicId: string;
  /** Số câu đúng ở lần làm gần nhất. */
  correct: number;
  /** Tổng số câu ở lần làm gần nhất. */
  total: number;
  /** Số lần đã làm. */
  attempts: number;
  /** Thời điểm làm gần nhất, ms. */
  lastAttemptAt: number;
}

/* ---------- Sổ lỗi ---------- */

/** Loại lỗi: tràn số, ca biên, độ phức tạp, cài đặt, hiểu sai đề, khác. */
export const MISTAKE_KINDS = [
  'overflow',
  'edge-case',
  'complexity',
  'implementation',
  'misread',
  'other',
] as const;
export type MistakeKind = (typeof MISTAKE_KINDS)[number];

/** Nguồn: đoán sai bước mô phỏng, câu hỏi, xem gợi ý, tự ghi. */
export const MISTAKE_SOURCES = ['simulation-guess', 'quiz', 'hint', 'manual'] as const;
export type MistakeSource = (typeof MISTAKE_SOURCES)[number];

/** Độ dài tối đa của ghi chú sổ lỗi (đơn vị code unit UTF-16). */
export const MISTAKE_NOTE_MAX = 2000;

/** Một mục sổ lỗi. Id của mục là id bản ghi chứa nó. */
export interface MistakeEntry {
  topicId?: string;
  problemKey?: string;
  kind: MistakeKind;
  note: string;
  source: MistakeSource;
  /** Thời điểm tạo mục, ms (khác `updatedAt` của bản ghi). */
  createdAt: number;
}

/* ---------- Thẻ ôn cách quãng ---------- */

/** Thứ thẻ ôn trỏ tới: một chủ đề, một câu hỏi, hoặc một mục sổ lỗi. */
export type ReviewRef =
  | { kind: 'topic'; subjectId: string; topicId: string }
  | { kind: 'question'; questionId: string }
  | { kind: 'mistake'; mistakeId: string };

/** Thẻ ôn cách quãng. Id thẻ là id bản ghi chứa nó. */
export interface ReviewCard {
  ref: ReviewRef;
  /** Hạn ôn kế tiếp, ms. */
  dueAt: number;
  /** Khoảng hiện tại, ngày (0 với thẻ mới). */
  intervalDays: number;
  /** Số lần đúng liên tiếp. */
  streak: number;
}

/* ---------- Bài luyện đã qua ---------- */

/** Cách đánh dấu: học sinh tự tích, hoặc đối chiếu bài nộp trên Codeforces. */
export const SOLVED_VIA = ['manual', 'codeforces'] as const;
export type SolvedVia = (typeof SOLVED_VIA)[number];

/** Một bài luyện đã qua. Id bản ghi: `solvedProblemId(...)`. */
export interface SolvedProblem {
  subjectId: string;
  /** `Problem.id` trong problems.json của chuyên đề. */
  problemId: string;
  via: SolvedVia;
  /** Thời điểm đánh dấu, ms. */
  solvedAt: number;
}

/* ---------- Bảng bộ sưu tập ---------- */

/** Ánh xạ tên bộ sưu tập → kiểu dữ liệu của bản ghi. */
export interface CollectionMap {
  quizResults: QuizResult;
  mistakes: MistakeEntry;
  reviewCards: ReviewCard;
  solvedProblems: SolvedProblem;
}
export type CollectionName = keyof CollectionMap;

export const COLLECTION_NAMES: readonly CollectionName[] = [
  'quizResults',
  'mistakes',
  'reviewCards',
  'solvedProblems',
];

/* ---------- Kiểm tra dữ liệu ---------- */

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isNonEmptyStr(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0 && v.length <= 200;
}

function isTime(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0;
}

function isOneOf<T extends string>(list: readonly T[], v: unknown): v is T {
  return typeof v === 'string' && (list as readonly string[]).includes(v);
}

/** Kiểm tra `QuizResult`; yêu cầu `correct ≤ total`. */
export const validateQuizResult: Validator<QuizResult> = (v) => {
  if (!isObj(v)) return null;
  const { subjectId, topicId, correct, total, attempts, lastAttemptAt } = v;
  if (!isNonEmptyStr(subjectId) || !isNonEmptyStr(topicId)) return null;
  if (!isCount(correct) || !isCount(total) || correct > total) return null;
  if (!isCount(attempts) || !isTime(lastAttemptAt)) return null;
  return { subjectId, topicId, correct, total, attempts, lastAttemptAt };
};

/** Kiểm tra `MistakeEntry`; ghi chú quá `MISTAKE_NOTE_MAX` ký tự là không hợp lệ. */
export const validateMistake: Validator<MistakeEntry> = (v) => {
  if (!isObj(v)) return null;
  const { topicId, problemKey, kind, note, source, createdAt } = v;
  if (topicId !== undefined && !isNonEmptyStr(topicId)) return null;
  if (problemKey !== undefined && !isNonEmptyStr(problemKey)) return null;
  if (!isOneOf(MISTAKE_KINDS, kind) || !isOneOf(MISTAKE_SOURCES, source)) return null;
  if (typeof note !== 'string' || note.length > MISTAKE_NOTE_MAX) return null;
  if (!isTime(createdAt)) return null;
  const out: MistakeEntry = { kind, note, source, createdAt };
  if (topicId !== undefined) out.topicId = topicId;
  if (problemKey !== undefined) out.problemKey = problemKey;
  return out;
};

function validateRef(v: unknown): ReviewRef | null {
  if (!isObj(v)) return null;
  if (v.kind === 'topic' && isNonEmptyStr(v.subjectId) && isNonEmptyStr(v.topicId)) {
    return { kind: 'topic', subjectId: v.subjectId, topicId: v.topicId };
  }
  if (v.kind === 'question' && isNonEmptyStr(v.questionId)) {
    return { kind: 'question', questionId: v.questionId };
  }
  if (v.kind === 'mistake' && isNonEmptyStr(v.mistakeId)) {
    return { kind: 'mistake', mistakeId: v.mistakeId };
  }
  return null;
}

/** Kiểm tra `ReviewCard`. */
export const validateReviewCard: Validator<ReviewCard> = (v) => {
  if (!isObj(v)) return null;
  const ref = validateRef(v.ref);
  const { dueAt, intervalDays, streak } = v;
  if (!ref || !isTime(dueAt) || !isCount(intervalDays) || !isCount(streak)) return null;
  return { ref, dueAt, intervalDays, streak };
};

/** Kiểm tra `SolvedProblem`. */
export const validateSolvedProblem: Validator<SolvedProblem> = (v) => {
  if (!isObj(v)) return null;
  const { subjectId, problemId, via, solvedAt } = v;
  if (!isNonEmptyStr(subjectId) || !isNonEmptyStr(problemId)) return null;
  if (!isOneOf(SOLVED_VIA, via) || !isTime(solvedAt)) return null;
  return { subjectId, problemId, via, solvedAt };
};

/** Bộ kiểm tra theo tên bộ sưu tập. */
export const VALIDATORS: { readonly [K in CollectionName]: Validator<CollectionMap[K]> } = {
  quizResults: validateQuizResult,
  mistakes: validateMistake,
  reviewCards: validateReviewCard,
  solvedProblems: validateSolvedProblem,
};

/* ---------- Hàm thuần tạo dữ liệu ---------- */

/** Id bản ghi kết quả câu hỏi của một chủ đề. */
export function quizResultId(subjectId: string, topicId: string): string {
  return `${subjectId}/${topicId}`;
}

/** Id bản ghi bài luyện đã qua của một bài trong một chuyên đề. */
export function solvedProblemId(subjectId: string, problemId: string): string {
  return `${subjectId}/${problemId}`;
}

/**
 * Kết quả mới sau một lần làm câu hỏi cuối bài.
 *
 * Parameters
 * ----------
 * prev : QuizResult | undefined
 *     Kết quả cũ (để cộng dồn số lần làm).
 * attempt : {subjectId, topicId, correct, total}
 *     Lần làm vừa xong.
 * now : int
 *     Thời điểm hiện tại, ms.
 */
export function recordQuizAttempt(
  prev: QuizResult | undefined,
  attempt: { subjectId: string; topicId: string; correct: number; total: number },
  now: number,
): QuizResult {
  return {
    ...attempt,
    attempts: (prev?.attempts ?? 0) + 1,
    lastAttemptAt: now,
  };
}
