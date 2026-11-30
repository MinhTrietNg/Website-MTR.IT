/**
 * Logic thuần của chế độ "Đoán trước" trong player mô phỏng.
 *
 * Khi chế độ bật và người học đi TỚI sang một bước có `predict` chưa trả lời
 * trong lượt xem này, player chưa hiện bước đó mà hỏi trước. Đi lùi, kéo thanh
 * chọn bước, về đầu/về cuối thì không hỏi. File này không đụng tới React hay DOM
 * để kiểm thử được bằng Vitest.
 */
import type { StepPrediction, TraceStep } from './types';

/** Khoá localStorage lưu lựa chọn bật/tắt chế độ đoán trước. */
export const PREDICT_STORAGE_KEY = 'mtr.viz.predict';

export interface PredictState {
  /** Bước đang chờ đoán (chưa hiện); null khi không hỏi. */
  pending: number | null;
  /** Lựa chọn người học vừa bấm cho câu đang hỏi; null khi chưa trả lời. */
  choice: number | null;
  /** Các bước đã trả lời hoặc bỏ qua trong lượt xem này (không hỏi lại). */
  seen: readonly number[];
  /** Số câu đoán đúng trong lượt xem. */
  correct: number;
  /** Số câu đã trả lời (không tính câu bỏ qua). */
  answered: number;
}

export type PredictAction =
  | { type: 'ask'; step: number }
  | { type: 'choose'; choice: number; answer: number }
  | { type: 'skip' }
  | { type: 'reveal' }
  | { type: 'cancel' }
  | { type: 'restart' };

export const initialPredictState: PredictState = {
  pending: null,
  choice: null,
  seen: [],
  correct: 0,
  answered: 0,
};

/** Trace có ít nhất một bước mang câu hỏi đoán trước. */
export function hasPredictions(steps: readonly TraceStep[]): boolean {
  return steps.some((s) => s.predict !== undefined);
}

/**
 * Bước `to` có cần hỏi trước khi hiện không, khi người học đi tới từ bước `from`.
 *
 * Parameters
 * ----------
 * steps : toàn bộ trace.
 * enabled : chế độ đoán trước đang bật.
 * state : trạng thái đoán của lượt xem.
 * from : bước đang hiện.
 * to : bước sắp hiện.
 *
 * Returns
 * -------
 * boolean
 *     True chỉ khi đi đúng một bước tới, bước đích có `predict` và chưa được
 *     trả lời/bỏ qua trong lượt xem này.
 */
export function shouldAsk(
  steps: readonly TraceStep[],
  enabled: boolean,
  state: PredictState,
  from: number,
  to: number,
): boolean {
  if (!enabled || to !== from + 1 || to <= 0 || to >= steps.length) return false;
  if (steps[to]?.predict === undefined) return false;
  return !state.seen.includes(to);
}

/** Câu hỏi của bước đang chờ, nếu có. */
export function pendingPrediction(
  steps: readonly TraceStep[],
  state: PredictState,
): StepPrediction | undefined {
  return state.pending === null ? undefined : steps[state.pending]?.predict;
}

const markSeen = (seen: readonly number[], step: number | null): readonly number[] =>
  step === null || seen.includes(step) ? seen : [...seen, step];

/** Máy trạng thái của chế độ đoán trước. */
export function predictReducer(state: PredictState, action: PredictAction): PredictState {
  switch (action.type) {
    case 'ask':
      return { ...state, pending: action.step, choice: null };
    case 'choose':
      // Mỗi câu chỉ chấm một lần.
      if (state.pending === null || state.choice !== null) return state;
      return {
        ...state,
        choice: action.choice,
        seen: markSeen(state.seen, state.pending),
        answered: state.answered + 1,
        correct: state.correct + (action.choice === action.answer ? 1 : 0),
      };
    case 'skip':
      if (state.pending === null) return state;
      return { ...state, pending: null, choice: null, seen: markSeen(state.seen, state.pending) };
    case 'reveal':
      return { ...state, pending: null, choice: null };
    case 'cancel':
      // Rời câu hỏi bằng cách khác (lùi, kéo thanh): câu chưa trả lời sẽ hỏi lại.
      return { ...state, pending: null, choice: null };
    case 'restart':
      return initialPredictState;
    default:
      return state;
  }
}

/**
 * Dựng câu hỏi đoán trước từ đáp án đúng và các lựa chọn nhiễu đã tính.
 *
 * Lọc lựa chọn trùng (kể cả trùng đáp án), giữ tối đa 4 lựa chọn và đặt đáp án
 * ở vị trí `slot` (lấy dư theo số lựa chọn) để đáp án không luôn đứng đầu.
 *
 * Parameters
 * ----------
 * prompt : câu hỏi.
 * correct : lựa chọn đúng.
 * wrong : các lựa chọn nhiễu (sai lầm hay gặp).
 * slot : vị trí mong muốn của đáp án.
 * explain : giải thích sau khi trả lời (tuỳ chọn).
 *
 * Returns
 * -------
 * StepPrediction | undefined
 *     undefined khi sau khi lọc còn ít hơn 2 lựa chọn.
 */
export function buildPrediction(
  prompt: string,
  correct: string,
  wrong: readonly string[],
  slot: number,
  explain?: string,
): StepPrediction | undefined {
  const others = [...new Set(wrong)].filter((w) => w !== correct).slice(0, 3);
  if (others.length === 0) return undefined;
  const answer = ((slot % (others.length + 1)) + others.length + 1) % (others.length + 1);
  const choices = [...others];
  choices.splice(answer, 0, correct);
  return explain === undefined ? { prompt, choices, answer } : { prompt, choices, answer, explain };
}

/** localStorage của trình duyệt; undefined khi không có hoặc bị chặn. */
export function browserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

/** Đọc lựa chọn bật/tắt đã lưu; mặc định tắt. */
export function readPredictPref(storage: Pick<Storage, 'getItem'> | undefined): boolean {
  try {
    return storage?.getItem(PREDICT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Lưu lựa chọn bật/tắt; bỏ qua lỗi (chế độ riêng tư, bộ nhớ bị chặn). */
export function writePredictPref(storage: Pick<Storage, 'setItem'> | undefined, on: boolean): void {
  try {
    storage?.setItem(PREDICT_STORAGE_KEY, on ? '1' : '0');
  } catch {
    // Không lưu được thì chỉ mất lựa chọn ở lần sau.
  }
}
