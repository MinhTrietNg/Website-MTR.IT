import { describe, expect, it } from 'vitest';
import type { TraceStep } from '@/visualizer/types';
import {
  PREDICT_STORAGE_KEY,
  buildPrediction,
  hasPredictions,
  initialPredictState,
  pendingPrediction,
  predictReducer,
  readPredictPref,
  shouldAsk,
  writePredictPref,
  type PredictState,
} from '@/visualizer/predict';

/** Trace giả: bước 2 và 4 có câu hỏi. */
function makeSteps(): TraceStep[] {
  const base = (i: number): TraceStep => ({
    line: 1,
    description: `Bước ${i}`,
    nodes: {},
    edges: {},
    structures: [],
  });
  const steps = [0, 1, 2, 3, 4].map(base);
  steps[2].predict = { prompt: 'mid?', choices: ['3', '4'], answer: 1 };
  steps[4].predict = { prompt: 'u?', choices: ['a', 'b', 'c'], answer: 0, explain: 'Vì a.' };
  return steps;
}

describe('shouldAsk', () => {
  const steps = makeSteps();
  const s0 = initialPredictState;

  it('chỉ hỏi khi bật chế độ và đi tới đúng một bước có predict', () => {
    expect(shouldAsk(steps, true, s0, 1, 2)).toBe(true);
    expect(shouldAsk(steps, false, s0, 1, 2)).toBe(false);
    expect(shouldAsk(steps, true, s0, 0, 1)).toBe(false);
  });

  it('không hỏi khi lùi, nhảy cóc qua điểm dừng hay ra ngoài trace', () => {
    expect(shouldAsk(steps, true, s0, 3, 2)).toBe(false);
    expect(shouldAsk(steps, true, s0, 0, 2)).toBe(false);
    expect(shouldAsk(steps, true, s0, 1, 4)).toBe(false);
    expect(shouldAsk(steps, true, s0, 4, 5)).toBe(false);
  });

  it('không hỏi lại câu đã trả lời hoặc bỏ qua trong lượt xem', () => {
    let s: PredictState = predictReducer(s0, { type: 'ask', step: 2 });
    s = predictReducer(s, { type: 'choose', choice: 0, answer: 1 });
    s = predictReducer(s, { type: 'reveal' });
    expect(shouldAsk(steps, true, s, 1, 2)).toBe(false);
    s = predictReducer(s, { type: 'ask', step: 4 });
    s = predictReducer(s, { type: 'skip' });
    expect(shouldAsk(steps, true, s, 3, 4)).toBe(false);
  });

  it('câu bị huỷ (lùi, kéo thanh) vẫn được hỏi lại', () => {
    let s = predictReducer(s0, { type: 'ask', step: 2 });
    s = predictReducer(s, { type: 'cancel' });
    expect(s.pending).toBeNull();
    expect(shouldAsk(steps, true, s, 1, 2)).toBe(true);
  });
});

describe('predictReducer', () => {
  const steps = makeSteps();

  it('đếm đúng/sai và chỉ chấm mỗi câu một lần', () => {
    let s = predictReducer(initialPredictState, { type: 'ask', step: 2 });
    expect(pendingPrediction(steps, s)?.prompt).toBe('mid?');
    s = predictReducer(s, { type: 'choose', choice: 1, answer: 1 });
    s = predictReducer(s, { type: 'choose', choice: 0, answer: 1 });
    expect(s.choice).toBe(1);
    expect(s).toMatchObject({ correct: 1, answered: 1 });
    s = predictReducer(s, { type: 'reveal' });
    s = predictReducer(s, { type: 'ask', step: 4 });
    s = predictReducer(s, { type: 'choose', choice: 2, answer: 0 });
    expect(s).toMatchObject({ correct: 1, answered: 2 });
  });

  it('bỏ qua không tính vào bộ đếm', () => {
    let s = predictReducer(initialPredictState, { type: 'ask', step: 2 });
    s = predictReducer(s, { type: 'skip' });
    expect(s).toMatchObject({ pending: null, correct: 0, answered: 0, seen: [2] });
  });

  it('không chấm khi không có câu đang hỏi', () => {
    const s = predictReducer(initialPredictState, { type: 'choose', choice: 0, answer: 0 });
    expect(s).toBe(initialPredictState);
  });

  it('restart xoá bộ đếm của lượt xem', () => {
    let s = predictReducer(initialPredictState, { type: 'ask', step: 2 });
    s = predictReducer(s, { type: 'choose', choice: 1, answer: 1 });
    s = predictReducer(s, { type: 'restart' });
    expect(s).toEqual(initialPredictState);
  });
});

describe('hasPredictions', () => {
  it('phát hiện trace có câu hỏi', () => {
    const steps = makeSteps();
    expect(hasPredictions(steps)).toBe(true);
    expect(hasPredictions(steps.map(({ predict: _p, ...rest }) => rest))).toBe(false);
  });
});

describe('buildPrediction', () => {
  it('lọc lựa chọn trùng và đặt đáp án theo slot', () => {
    const p = buildPrediction('mid?', '5', ['6', '5', '6', '11'], 1);
    expect(p?.choices).toEqual(['6', '5', '11']);
    expect(p?.answer).toBe(1);
    expect(p?.choices[p.answer]).toBe('5');
  });

  it('bỏ câu khi còn ít hơn 2 lựa chọn', () => {
    expect(buildPrediction('u?', '1', ['1', '1'], 0)).toBeUndefined();
  });

  it('giữ tối đa 4 lựa chọn', () => {
    const p = buildPrediction('x?', 'a', ['b', 'c', 'd', 'e'], 7);
    expect(p?.choices.length).toBe(4);
    expect(p?.choices[p.answer]).toBe('a');
  });
});

describe('lưu lựa chọn bật/tắt', () => {
  it('mặc định tắt, ghi và đọc lại được', () => {
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    };
    expect(readPredictPref(store)).toBe(false);
    writePredictPref(store, true);
    expect(mem.get(PREDICT_STORAGE_KEY)).toBe('1');
    expect(readPredictPref(store)).toBe(true);
  });

  it('bộ nhớ ném lỗi thì coi như tắt, không văng lỗi', () => {
    const broken = {
      getItem: (): string | null => {
        throw new Error('blocked');
      },
      setItem: (): void => {
        throw new Error('blocked');
      },
    };
    expect(readPredictPref(broken)).toBe(false);
    expect(() => writePredictPref(broken, true)).not.toThrow();
    expect(readPredictPref(undefined)).toBe(false);
  });
});
