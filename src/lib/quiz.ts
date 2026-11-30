/**
 * Logic thuần của câu hỏi cuối bài: lọc dữ liệu, trạng thái làm bài, chấm điểm
 * và đọc/ghi kết quả qua kho cục bộ. Không đụng DOM để test được trong Node.
 */
import type { QuizQuestion, TopicQuiz } from '@/content/practice-types';
import {
  quizResultId,
  recordQuizAttempt,
  type CollectionMap,
  type QuizResult,
} from '@/lib/store';

/* ---------- Dữ liệu ---------- */

function isQuestion(v: unknown): v is QuizQuestion {
  if (v === null || typeof v !== 'object') return false;
  const q = v as Record<string, unknown>;
  if (typeof q.prompt !== 'string' || typeof q.explain !== 'string') return false;
  if (!Array.isArray(q.choices) || q.choices.length < 2) return false;
  if (!q.choices.every((c) => typeof c === 'string')) return false;
  const a = q.answer;
  return typeof a === 'number' && Number.isInteger(a) && a >= 0 && a < q.choices.length;
}

/**
 * Lấy câu hỏi của một chủ đề từ nội dung thô của `quizzes.json`.
 *
 * Parameters
 * ----------
 * file : unknown
 *     Nội dung đã parse của tệp (có thể hỏng hoặc thiếu).
 * topicId : str
 *     Id chủ đề.
 *
 * Returns
 * -------
 * list of QuizQuestion
 *     Các câu hợp lệ theo thứ tự trong tệp; rỗng nếu không có chủ đề.
 */
export function pickTopicQuestions(file: unknown, topicId: string): QuizQuestion[] {
  if (file === null || typeof file !== 'object') return [];
  const quizzes = (file as { quizzes?: unknown }).quizzes;
  if (!Array.isArray(quizzes)) return [];
  const quiz = quizzes.find(
    (q): q is TopicQuiz =>
      q !== null && typeof q === 'object' && (q as TopicQuiz).topic === topicId,
  );
  if (!quiz || !Array.isArray(quiz.questions)) return [];
  return quiz.questions.filter(isQuestion);
}

/* ---------- Trạng thái làm bài ---------- */

/** Trạng thái một lượt làm: lựa chọn và câu đã chấm, theo chỉ số câu. */
export interface QuizState {
  /** Lựa chọn của từng câu, `null` khi chưa chọn. */
  selected: Array<number | null>;
  /** Câu đã bấm "Kiểm tra" (lựa chọn bị khóa). */
  checked: boolean[];
  /** Chỉ số câu đang hiện. */
  current: number;
}

/** Trạng thái ban đầu cho `count` câu. */
export function initialQuizState(count: number): QuizState {
  const n = Math.max(0, Math.floor(count));
  return {
    selected: Array.from({ length: n }, () => null),
    checked: Array.from({ length: n }, () => false),
    current: 0,
  };
}

/** Chọn lựa chọn `choice` cho câu `index`; bỏ qua nếu câu đã chấm. */
export function selectChoice(state: QuizState, index: number, choice: number): QuizState {
  if (index < 0 || index >= state.selected.length || state.checked[index]) return state;
  const selected = state.selected.slice();
  selected[index] = choice;
  return { ...state, selected };
}

/** Chấm câu `index`; chỉ chấm khi đã chọn và chưa chấm. */
export function checkQuestion(state: QuizState, index: number): QuizState {
  if (state.selected[index] == null || state.checked[index]) return state;
  const checked = state.checked.slice();
  checked[index] = true;
  return { ...state, checked };
}

/** Sang câu kế tiếp (dừng ở câu cuối). */
export function nextQuestion(state: QuizState): QuizState {
  const last = state.selected.length - 1;
  return { ...state, current: Math.min(state.current + 1, Math.max(0, last)) };
}

/** Mọi câu đều đã chấm (bộ rỗng tính là chưa xong). */
export function isFinished(state: QuizState): boolean {
  return state.checked.length > 0 && state.checked.every(Boolean);
}

/** Số câu đúng trong các câu đã chấm và tổng số câu. */
export function quizScore(
  questions: readonly QuizQuestion[],
  state: QuizState,
): { correct: number; total: number } {
  let correct = 0;
  questions.forEach((q, i) => {
    if (state.checked[i] && state.selected[i] === q.answer) correct++;
  });
  return { correct, total: questions.length };
}

/**
 * Trạng thái hiển thị của một lựa chọn.
 *
 * - `idle`: chưa chọn; `selected`: đang chọn, chưa chấm.
 * - Sau khi chấm: `correct` (đáp án đúng, em chọn), `wrong` (em chọn sai),
 *   `answer` (đáp án đúng em không chọn), `idle` (còn lại).
 */
export type ChoiceStatus = 'idle' | 'selected' | 'correct' | 'wrong' | 'answer';

export function choiceStatus(
  question: QuizQuestion,
  state: QuizState,
  index: number,
  choice: number,
): ChoiceStatus {
  const picked = state.selected[index] === choice;
  if (!state.checked[index]) return picked ? 'selected' : 'idle';
  if (choice === question.answer) return picked ? 'correct' : 'answer';
  return picked ? 'wrong' : 'idle';
}

/* ---------- Lưu kết quả ---------- */

/** Phần của `LocalStore` mà câu hỏi cuối bài dùng (để test thay bằng kho giả). */
export interface QuizStoreLike {
  get(name: 'quizResults', id: string): CollectionMap['quizResults'] | undefined;
  put(name: 'quizResults', id: string, data: CollectionMap['quizResults']): unknown;
}

/** Kết quả đã lưu của chủ đề; lỗi đọc trả `null`, không ném. */
export function readQuizResult(
  store: QuizStoreLike | null,
  subjectId: string,
  topicId: string,
): QuizResult | null {
  if (!store) return null;
  try {
    return store.get('quizResults', quizResultId(subjectId, topicId)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Ghi một lần làm xong; lỗi ghi (hết chỗ, lược đồ mới hơn…) trả `null`.
 *
 * Returns
 * -------
 * QuizResult or None
 *     Kết quả mới, kể cả khi ghi xuống bộ lưu trữ thất bại thì vẫn trả bản
 *     tính được để giao diện hiển thị; `null` chỉ khi không có kho.
 */
export function saveQuizResult(
  store: QuizStoreLike | null,
  attempt: { subjectId: string; topicId: string; correct: number; total: number },
  now: number,
): QuizResult | null {
  if (!store) return null;
  const prev = readQuizResult(store, attempt.subjectId, attempt.topicId) ?? undefined;
  const next = recordQuizAttempt(prev, attempt, now);
  try {
    store.put('quizResults', quizResultId(attempt.subjectId, attempt.topicId), next);
  } catch {
    // Lưu thất bại không chặn giao diện: vẫn trả kết quả vừa tính.
  }
  return next;
}
