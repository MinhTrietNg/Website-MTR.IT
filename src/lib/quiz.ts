/**
 * Logic thuần của câu hỏi cuối bài: lọc dữ liệu, trạng thái làm bài, chấm điểm
 * và đọc/ghi kết quả qua kho cục bộ. Không đụng DOM để test được trong Node.
 */
import type { QuizQuestion, TopicQuiz } from '@/content/practice-types';
import {
  LocalStore,
  MISTAKE_NOTE_MAX,
  quizResultId,
  recordQuizAttempt,
  type CollectionMap,
  type MistakeEntry,
  type QuizResult,
} from '@/lib/store';

/* ---------- Kho dùng chung ---------- */

let sharedStore: LocalStore | null | undefined;

/**
 * Kho cục bộ dùng chung cho câu hỏi cuối bài và trang tiến độ.
 *
 * Returns
 * -------
 * LocalStore or None
 *     `null` khi không tạo được kho (môi trường chặn lưu trữ hoàn toàn).
 */
export function getLocalStore(): LocalStore | null {
  if (sharedStore === undefined) {
    try {
      sharedStore = new LocalStore();
    } catch {
      sharedStore = null;
    }
  }
  return sharedStore;
}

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

/* ---------- Tự ghi sổ lỗi khi trả lời sai ---------- */

/** Phần của `LocalStore` mà việc ghi sổ lỗi dùng. */
export interface MistakeStoreLike {
  get(name: 'mistakes', id: string): MistakeEntry | undefined;
  put(name: 'mistakes', id: string, data: MistakeEntry): unknown;
}

/** Tiền tố id của mục sổ lỗi sinh từ câu hỏi cuối bài. */
export const QUIZ_MISTAKE_PREFIX = 'quiz:';

/** Băm FNV-1a 32 bit, viết cơ số 36; đủ để phân biệt các câu trong một chủ đề. */
function shortHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/**
 * Id cố định của mục sổ lỗi cho một câu hỏi.
 *
 * Băm theo đề câu hỏi (không theo thứ tự) nên đổi thứ tự câu trong tệp vẫn
 * trỏ đúng mục cũ; làm lại và sai lần nữa chỉ cập nhật, không thêm mục mới.
 */
export function quizMistakeId(
  subjectId: string,
  topicId: string,
  prompt: string,
): string {
  return `${QUIZ_MISTAKE_PREFIX}${subjectId}/${topicId}:${shortHash(prompt)}`;
}

/** Cắt chuỗi về tối đa `max` ký tự, thêm dấu ba chấm khi bị cắt. */
export function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length <= max ? t : `${t.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Bỏ dấu in đậm `**` để ghi chú đọc được dạng chữ thường. */
function plain(text: string): string {
  return text.replace(/\*\*/g, '');
}

/** Ghi chú mặc định: đề rút gọn và đáp án đúng; luôn trong giới hạn độ dài. */
export function quizMistakeNote(question: QuizQuestion): string {
  const prompt = clip(plain(question.prompt), 240);
  const answer = clip(plain(question.choices[question.answer] ?? ''), 160);
  return clip(`Câu hỏi: ${prompt}\nĐáp án đúng: ${answer}`, MISTAKE_NOTE_MAX);
}

/**
 * Ghi (hoặc cập nhật) mục sổ lỗi cho một câu trả lời sai.
 *
 * Mục đã có cho đúng câu đó giữ nguyên loại lỗi, ghi chú (có thể người học
 * đã sửa) và thời điểm tạo; chỉ ghi lại để đưa mục lên đầu danh sách.
 * Mục đã xóa thì tạo lại như mới.
 *
 * Returns
 * -------
 * str or None
 *     Id mục; `null` khi không có kho hoặc ghi thất bại (không ném).
 */
export function recordQuizMistake(
  store: MistakeStoreLike | null,
  info: { subjectId: string; topicId: string; question: QuizQuestion },
  now: number,
): string | null {
  if (!store) return null;
  const id = quizMistakeId(info.subjectId, info.topicId, info.question.prompt);
  try {
    const prev = store.get('mistakes', id);
    const entry: MistakeEntry = prev
      ? { ...prev }
      : {
          topicId: info.topicId,
          problemKey: id,
          kind: 'other',
          note: quizMistakeNote(info.question),
          source: 'quiz',
          createdAt: now,
        };
    store.put('mistakes', id, entry);
    return id;
  } catch {
    return null;
  }
}
