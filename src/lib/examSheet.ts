import type { ExamSubtask } from '@/content/practice-types';

/**
 * Phiếu ước lượng của trang bài thi: học sinh tích các subtask nghĩ mình làm
 * được rồi chốt, sau đó mở bậc thang và tự đánh dấu subtask đã làm được.
 * Lưu ở localStorage khóa `mtr.exam.<id>`.
 */
export interface ExamSheet {
  /** Subtask học sinh dự kiến làm được (trước khi mở gợi ý). */
  estimate: string[];
  /** Đã chốt ước lượng hay bỏ qua phiếu. */
  locked: boolean;
  /** Bỏ qua phiếu: không so sánh ước lượng ở cuối trang. */
  skipped: boolean;
  /** Subtask học sinh xác nhận đã tự làm được sau khi xem lời giải. */
  solved: string[];
}

export const EMPTY_SHEET: ExamSheet = {
  estimate: [],
  locked: false,
  skipped: false,
  solved: [],
};

export const sheetKey = (examId: string): string => `mtr.exam.${examId}`;

/** Tổng điểm của các subtask có id trong `ids` (id lạ bị bỏ qua, không đếm trùng). */
export function sumPoints(
  subtasks: readonly Pick<ExamSubtask, 'id' | 'points'>[],
  ids: readonly string[],
): number {
  const set = new Set(ids);
  return subtasks.reduce((s, st) => (set.has(st.id) ? s + st.points : s), 0);
}

/** Tổng điểm của đề: `totalPoints` nếu có, không thì cộng điểm các subtask. */
export function examTotal(
  subtasks: readonly Pick<ExamSubtask, 'id' | 'points'>[],
  totalPoints?: number,
): number {
  return totalPoints ?? subtasks.reduce((s, st) => s + st.points, 0);
}

/** Bật/tắt một id trong danh sách, giữ thứ tự xuất hiện. */
export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}

export interface SheetComparison {
  estimated: number;
  actual: number;
  /** Thực tế trừ ước lượng: dương là làm tốt hơn dự kiến. */
  delta: number;
}

/** So sánh ước lượng ban đầu với số điểm học sinh tự xác nhận làm được. */
export function compareSheet(
  subtasks: readonly Pick<ExamSubtask, 'id' | 'points'>[],
  sheet: Pick<ExamSheet, 'estimate' | 'solved'>,
): SheetComparison {
  const estimated = sumPoints(subtasks, sheet.estimate);
  const actual = sumPoints(subtasks, sheet.solved);
  return { estimated, actual, delta: actual - estimated };
}

const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

/** Đọc phiếu đã lưu; sai dạng hay thiếu thì trả phiếu rỗng. */
export function parseSheet(raw: string | null): ExamSheet {
  if (!raw) return EMPTY_SHEET;
  try {
    const v: unknown = JSON.parse(raw);
    if (v === null || typeof v !== 'object') return EMPTY_SHEET;
    const o = v as Record<string, unknown>;
    return {
      estimate: strList(o.estimate),
      locked: o.locked === true,
      skipped: o.skipped === true,
      solved: strList(o.solved),
    };
  } catch {
    return EMPTY_SHEET;
  }
}

/** Đọc phiếu từ localStorage (bị chặn thì coi như chưa có). */
export function readSheet(examId: string): ExamSheet {
  try {
    return parseSheet(window.localStorage.getItem(sheetKey(examId)));
  } catch {
    return EMPTY_SHEET;
  }
}

/** Ghi phiếu vào localStorage; lỗi (chế độ riêng tư, hết chỗ) thì bỏ qua. */
export function writeSheet(examId: string, sheet: ExamSheet): void {
  try {
    window.localStorage.setItem(sheetKey(examId), JSON.stringify(sheet));
  } catch {
    // Không lưu được thì phiếu chỉ sống trong phiên này.
  }
}
