import type { ExamContest, ExamProblem, ExamSubtask } from '@/content/practice-types';

/**
 * Tra cứu hai chiều giữa nhãn `patterns` của subtask kho đề và Sổ tay ăn điểm.
 * Chỉ gồm hàm thuần: việc nạp bài thi và mẫu (lười, theo chunk) do trang lo,
 * rồi truyền kết quả vào đây.
 *
 * Nhãn `patterns` có hai loại: id một mẫu Sổ tay (ví dụ `n-vua-binh-phuong`)
 * và nhãn tự do (ví dụ "trâu", "QHĐ"). Chỉ loại thứ nhất được dẫn link.
 */

/** Đường dẫn tới trang một mẫu Sổ tay. */
export const patternHref = (id: string): string => `/so-tay/${id}`;

/** Đường dẫn tới trang một bài trong kho đề. */
export const examHref = (id: string): string => `/de-thi/${id}`;

/** Số thứ tự hiển thị của subtask: bỏ tiền tố nội bộ "st" của id. */
export const subtaskNumber = (id: string): string => id.replace(/^st/i, '');

/** Một nhãn mẫu đã tra: có `href` khi nhãn là id có thật trong Sổ tay. */
export interface PatternLabel {
  /** Nhãn gốc trong dữ liệu, dùng làm key. */
  label: string;
  /** Chữ hiển thị: tên mẫu khi đã biết, nếu không thì chính nhãn. */
  text: string;
  /** Liên kết tới trang mẫu; `null` với nhãn tự do hoặc id không có. */
  href: string | null;
}

/** Bỏ khoảng trắng hai đầu, bỏ nhãn rỗng và nhãn lặp, giữ thứ tự. */
function uniqueLabels(labels: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of labels) {
    const label = raw.trim();
    if (label && !seen.has(label)) {
      seen.add(label);
      out.push(label);
    }
  }
  return out;
}

/**
 * Đổi nhãn `patterns` của một subtask thành nhãn hiển thị.
 *
 * Parameters
 * ----------
 * labels : nhãn gốc của subtask.
 * isPattern : id có trong Sổ tay hay không.
 * titles : tên các mẫu đã nạp; mẫu chưa nạp xong thì tạm hiện id.
 *
 * Returns
 * -------
 * Nhãn theo thứ tự gốc, không lặp. Nhãn không phải id Sổ tay (kể cả id gõ sai)
 * thành nhãn thường không liên kết, để trang không bao giờ dẫn tới trang 404.
 */
export function patternLabels(
  labels: readonly string[],
  isPattern: (id: string) => boolean,
  titles: ReadonlyMap<string, string>,
): PatternLabel[] {
  return uniqueLabels(labels).map((label) =>
    isPattern(label)
      ? { label, text: titles.get(label) ?? label, href: patternHref(label) }
      : { label, text: label, href: null },
  );
}

/** Các id Sổ tay (không lặp) xuất hiện trong mọi subtask, để nạp tên mẫu. */
export function playbookIdsIn(
  subtasks: readonly Pick<ExamSubtask, 'patterns'>[],
  isPattern: (id: string) => boolean,
): string[] {
  return uniqueLabels(subtasks.flatMap((st) => st.patterns ?? [])).filter(
    isPattern,
  );
}

/** Một subtask dùng mẫu. */
export interface PatternUseSubtask {
  id: string;
  /** Số thứ tự hiển thị, ví dụ "2". */
  no: string;
  points: number;
}

/** Một bài trong kho đề có ít nhất một subtask dùng mẫu. */
export interface PatternUse {
  examId: string;
  title: string;
  href: string;
  contest: ExamContest;
  subtasks: PatternUseSubtask[];
}

type ExamLike = Pick<ExamProblem, 'id' | 'title' | 'contest' | 'subtasks'>;

/**
 * Các bài và subtask có nhãn `patterns` chứa `patternId`.
 *
 * Parameters
 * ----------
 * patternId : id mẫu Sổ tay.
 * exams : các bài đã nạp; phần tử `null` (nạp lỗi) bị bỏ qua.
 *
 * Returns
 * -------
 * Bài theo thứ tự đầu vào, subtask theo thứ tự trong đề; bài không có subtask
 * nào dùng mẫu thì không có mặt. Mảng rỗng nghĩa là trang ẩn mục này.
 */
export function examsUsingPattern(
  patternId: string,
  exams: readonly (ExamLike | null | undefined)[],
): PatternUse[] {
  const id = patternId.trim();
  if (!id) return [];
  const out: PatternUse[] = [];
  for (const exam of exams) {
    if (!exam) continue;
    const subtasks = exam.subtasks
      .filter((st) => (st.patterns ?? []).some((p) => p.trim() === id))
      .map((st) => ({ id: st.id, no: subtaskNumber(st.id), points: st.points }));
    if (subtasks.length > 0)
      out.push({
        examId: exam.id,
        title: exam.title,
        href: examHref(exam.id),
        contest: exam.contest,
        subtasks,
      });
  }
  return out;
}
