/**
 * Logic thuần của trang "Tiến độ của tôi": tổng hợp tiến độ theo chuyên đề,
 * thống kê câu hỏi cuối bài, lọc sổ lỗi, kiểm tra mục tự ghi và tóm tắt lần
 * khôi phục. Không đụng DOM hay bộ lưu trữ để test được trong Node.
 */
import {
  MISTAKE_KINDS,
  MISTAKE_NOTE_MAX,
  type ImportReport,
  type LiveRecord,
  type MistakeEntry,
  type MistakeKind,
  type MistakeSource,
  type QuizResult,
} from '@/lib/store';
import { QUIZ_MISTAKE_PREFIX } from '@/lib/quiz';

/* ---------- Nhãn ---------- */

/** Nhãn tiếng Việt của loại lỗi (hiển thị dạng chữ, không chỉ dựa vào màu). */
export const MISTAKE_KIND_LABELS: Readonly<Record<MistakeKind, string>> = {
  overflow: 'Tràn số',
  'edge-case': 'Ca biên',
  complexity: 'Độ phức tạp',
  implementation: 'Cài đặt',
  misread: 'Hiểu sai đề',
  other: 'Khác',
};

/** Nhãn nguồn của mục sổ lỗi. */
export const MISTAKE_SOURCE_LABELS: Readonly<Record<MistakeSource, string>> = {
  'simulation-guess': 'Đoán bước mô phỏng',
  quiz: 'Câu hỏi cuối bài',
  hint: 'Xem gợi ý',
  manual: 'Tự ghi',
};

/** Kiểm tra chuỗi là một loại lỗi hợp lệ. */
export function isMistakeKind(v: string): v is MistakeKind {
  return (MISTAKE_KINDS as readonly string[]).includes(v);
}

/* ---------- Tiến độ theo chuyên đề ---------- */

/** Dữ liệu tối thiểu của một chuyên đề để tổng hợp. */
export interface SubjectInput {
  id: string;
  title: string;
  /** Id các chủ đề hiện có trên lộ trình. */
  topicIds: readonly string[];
}

/** Một dòng tiến độ. */
export interface SubjectProgressRow {
  subjectId: string;
  title: string;
  done: number;
  total: number;
  /** Phần trăm đã học, làm tròn xuống (0 khi chuyên đề chưa có chủ đề). */
  percent: number;
}

/** Tổng hợp tiến độ toàn bộ. */
export interface ProgressOverview {
  rows: SubjectProgressRow[];
  done: number;
  total: number;
  percent: number;
}

function percentOf(part: number, whole: number): number {
  return whole > 0 ? Math.floor((part * 100) / whole) : 0;
}

/**
 * Đếm chủ đề đã học theo từng chuyên đề.
 *
 * Parameters
 * ----------
 * subjects : list of SubjectInput
 *     Chuyên đề theo thứ tự hiển thị; chuyên đề không có chủ đề bị bỏ.
 * doneOf : callable
 *     Trả tập id chủ đề đã đánh dấu học của một chuyên đề.
 *
 * Notes
 * -----
 * Chỉ đếm id còn trên lộ trình: chủ đề đã đổi tên hoặc bị xóa không làm số
 * đã học vượt tổng.
 */
export function summarizeProgress(
  subjects: readonly SubjectInput[],
  doneOf: (subjectId: string) => ReadonlySet<string>,
): ProgressOverview {
  const rows: SubjectProgressRow[] = [];
  let done = 0;
  let total = 0;
  for (const s of subjects) {
    if (s.topicIds.length === 0) continue;
    const set = doneOf(s.id);
    const d = s.topicIds.filter((id) => set.has(id)).length;
    rows.push({
      subjectId: s.id,
      title: s.title,
      done: d,
      total: s.topicIds.length,
      percent: percentOf(d, s.topicIds.length),
    });
    done += d;
    total += s.topicIds.length;
  }
  return { rows, done, total, percent: percentOf(done, total) };
}

/* ---------- Câu hỏi cuối bài ---------- */

/** Ngưỡng tỉ lệ đúng dưới đó nên ôn lại. */
export const WEAK_RATIO = 0.7;

/** Chủ đề điểm thấp. */
export interface WeakTopic {
  subjectId: string;
  topicId: string;
  title: string;
  correct: number;
  total: number;
  percent: number;
  lastAttemptAt: number;
}

/** Thống kê câu hỏi cuối bài. */
export interface QuizOverview {
  /** Số chủ đề đã làm (còn trên lộ trình, có ít nhất một câu). */
  attempted: number;
  /** Trung bình tỉ lệ đúng của lần làm gần nhất mỗi chủ đề, %; `null` khi chưa làm. */
  averagePercent: number | null;
  /** Chủ đề dưới ngưỡng, tỉ lệ thấp nhất trước. */
  weak: WeakTopic[];
}

/**
 * Tổng hợp kết quả câu hỏi cuối bài.
 *
 * Parameters
 * ----------
 * results : list of QuizResult
 *     Kết quả đã lưu (mỗi chủ đề một bản).
 * titleOf : callable
 *     Tên chủ đề, hoặc `undefined` nếu chủ đề không còn; kết quả đó bị bỏ.
 * threshold : float, optional
 *     Ngưỡng tỉ lệ đúng; mặc định `WEAK_RATIO`.
 */
export function summarizeQuiz(
  results: readonly QuizResult[],
  titleOf: (subjectId: string, topicId: string) => string | undefined,
  threshold: number = WEAK_RATIO,
): QuizOverview {
  let sum = 0;
  let attempted = 0;
  const weak: WeakTopic[] = [];
  for (const r of results) {
    if (r.total <= 0) continue;
    const title = titleOf(r.subjectId, r.topicId);
    if (title === undefined) continue;
    const ratio = r.correct / r.total;
    sum += ratio;
    attempted += 1;
    if (ratio < threshold) {
      weak.push({
        subjectId: r.subjectId,
        topicId: r.topicId,
        title,
        correct: r.correct,
        total: r.total,
        percent: Math.round(ratio * 100),
        lastAttemptAt: r.lastAttemptAt,
      });
    }
  }
  weak.sort(
    (a, b) =>
      a.correct / a.total - b.correct / b.total || a.lastAttemptAt - b.lastAttemptAt,
  );
  return {
    attempted,
    averagePercent: attempted > 0 ? Math.round((sum / attempted) * 100) : null,
    weak,
  };
}

/* ---------- Sổ lỗi ---------- */

/** Một mục sổ lỗi để hiển thị. */
export interface MistakeItem {
  id: string;
  entry: MistakeEntry;
  /** Lần ghi cuối, ms. */
  updatedAt: number;
  /** Chuyên đề suy ra từ chủ đề; `undefined` khi không gắn chủ đề. */
  subjectId?: string;
}

/** Bộ lọc sổ lỗi: `all` là không lọc; `none` (chuyên đề) là mục không gắn chủ đề. */
export interface MistakeFilter {
  kind: MistakeKind | 'all';
  subject: string | 'all' | 'none';
}

/**
 * Chuyên đề của một mục sổ lỗi.
 *
 * Ưu tiên tra theo chủ đề; mục sinh từ câu hỏi còn mang chuyên đề trong id
 * (`quiz:<chuyên đề>/<chủ đề>:…`) nên vẫn suy được khi chủ đề đã đổi.
 */
export function mistakeSubject(
  id: string,
  entry: MistakeEntry,
  subjectOfTopic: (topicId: string) => string | undefined,
): string | undefined {
  if (entry.topicId) {
    const s = subjectOfTopic(entry.topicId);
    if (s) return s;
  }
  const key = entry.problemKey ?? id;
  if (key.startsWith(QUIZ_MISTAKE_PREFIX)) {
    const rest = key.slice(QUIZ_MISTAKE_PREFIX.length);
    const slash = rest.indexOf('/');
    if (slash > 0) return rest.slice(0, slash);
  }
  return undefined;
}

/** Chuyển bản ghi của kho thành mục hiển thị. */
export function toMistakeItems(
  records: ReadonlyArray<LiveRecord<MistakeEntry>>,
  subjectOfTopic: (topicId: string) => string | undefined,
): MistakeItem[] {
  return records.map((r) => ({
    id: r.id,
    entry: r.data,
    updatedAt: r.updatedAt,
    subjectId: mistakeSubject(r.id, r.data, subjectOfTopic),
  }));
}

/**
 * Lọc và sắp sổ lỗi: mới nhất trước (theo lần ghi cuối, rồi thời điểm tạo, rồi id).
 */
export function filterMistakes(
  items: readonly MistakeItem[],
  filter: MistakeFilter,
): MistakeItem[] {
  return items
    .filter((m) => filter.kind === 'all' || m.entry.kind === filter.kind)
    .filter((m) => {
      if (filter.subject === 'all') return true;
      if (filter.subject === 'none') return m.subjectId === undefined;
      return m.subjectId === filter.subject;
    })
    .sort(
      (a, b) =>
        b.updatedAt - a.updatedAt ||
        b.entry.createdAt - a.entry.createdAt ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
}

/** Bản nháp của form mục tự ghi. */
export interface MistakeDraft {
  kind: string;
  topicId: string;
  note: string;
}

/**
 * Kiểm tra bản nháp và dựng mục sổ lỗi tự ghi.
 *
 * Returns
 * -------
 * entry : MistakeEntry or None
 *     Mục hợp lệ; `null` khi có lỗi.
 * error : str or None
 *     Thông báo lỗi tiếng Việt cho người học.
 */
export function buildManualMistake(
  draft: MistakeDraft,
  now: number,
  topicExists: (topicId: string) => boolean,
): { entry: MistakeEntry | null; error: string | null } {
  const note = draft.note.trim();
  if (!isMistakeKind(draft.kind)) return { entry: null, error: 'Hãy chọn loại lỗi.' };
  if (note.length === 0) return { entry: null, error: 'Hãy viết ghi chú.' };
  if (note.length > MISTAKE_NOTE_MAX) {
    return { entry: null, error: `Ghi chú dài quá ${MISTAKE_NOTE_MAX} ký tự.` };
  }
  if (draft.topicId && !topicExists(draft.topicId)) {
    return { entry: null, error: 'Chủ đề không còn tồn tại.' };
  }
  const entry: MistakeEntry = {
    kind: draft.kind,
    note,
    source: 'manual',
    createdAt: now,
  };
  if (draft.topicId) entry.topicId = draft.topicId;
  return { entry, error: null };
}

/* ---------- Sao lưu ---------- */

/** Kích thước tối đa của tệp khôi phục, byte. */
export const BACKUP_MAX_BYTES = 5 * 1024 * 1024;

/** Tên tệp sao lưu theo ngày (giờ địa phương). */
export function backupFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  return `mtr-it-sao-luu-${day}.json`;
}

/**
 * Các chủ đề đã học trong tệp mà máy này chưa đánh dấu (hợp nhất kiểu hợp).
 *
 * Parameters
 * ----------
 * done : dict
 *     `legacyProgress.done` của tệp: chuyên đề → id chủ đề.
 * doneOf : callable
 *     Tập đã học hiện có trên máy.
 * topicExists : callable
 *     Bỏ chủ đề không còn trên lộ trình.
 */
export function legacyTopicsToAdd(
  done: Readonly<Record<string, readonly string[]>>,
  doneOf: (subjectId: string) => ReadonlySet<string>,
  topicExists: (subjectId: string, topicId: string) => boolean,
): Array<{ subjectId: string; topicId: string }> {
  const out: Array<{ subjectId: string; topicId: string }> = [];
  for (const [subjectId, ids] of Object.entries(done)) {
    const have = doneOf(subjectId);
    for (const topicId of ids) {
      if (!have.has(topicId) && topicExists(subjectId, topicId)) {
        out.push({ subjectId, topicId });
      }
    }
  }
  return out;
}

/** Câu báo kết quả khôi phục. */
export function describeImport(report: ImportReport, topicsAdded: number): string {
  let added = 0;
  let updated = 0;
  for (const s of Object.values(report.stats)) {
    added += s.added;
    updated += s.updated;
  }
  const parts = [`Đã nhập ${added} bản ghi mới`, `cập nhật ${updated} bản ghi`];
  if (topicsAdded > 0) parts.push(`đánh dấu thêm ${topicsAdded} chủ đề đã học`);
  let msg = `${parts.join(', ')}.`;
  if (added === 0 && updated === 0 && topicsAdded === 0) {
    msg = 'Không có gì mới: dữ liệu trong tệp đã có sẵn trên máy này.';
  }
  if (report.rejected > 0) msg += ` Bỏ qua ${report.rejected} bản ghi hỏng.`;
  return msg;
}
