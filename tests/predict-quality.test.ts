/**
 * Kiểm chất lượng câu hỏi "đoán bước kế" (`TraceStep.predict`) của mọi mô phỏng.
 *
 * `visualizer-traces.test.ts` chỉ kiểm hình thức (số lựa chọn, answer trong
 * khoảng...). File này bắt các lỗi nội dung mà các lượt phản biện thủ công cứ
 * gặp lại: quá ít/quá nhiều câu, câu dồn sát nhau, đáp án lặp một kiểu, đáp án
 * số không khớp với bước được hiện, lời văn sai quy ước, câu hỏi trùng nhau.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { listVisualizationIds, loadVisualization } from '@/visualizer/registry';
import type { StepPrediction, TraceStep } from '@/visualizer/types';

/** Số câu hỏi đoán trước cho phép trong một mô phỏng. */
const MIN_PREDICTS = 3;
const MAX_PREDICTS = 5;
/** Số câu tối đa được có cùng một chuỗi đáp án đúng. */
const MAX_SAME_ANSWER = 2;
/** Độ dài tối thiểu của `explain` khi có. */
const MIN_EXPLAIN_LEN = 20;

/**
 * Ngoại lệ của quy tắc "đáp án số phải hiện trong bước được hỏi".
 *
 * Chỉ thêm sau khi đã đọc câu hỏi và xác nhận đáp án đúng nhưng con số không
 * được in ra ở bước đó. Mỗi mục phải có comment lý do.
 */
const KNOWN_EXCEPTIONS: Record<string, number[]> = {};

const ids = listVisualizationIds().sort();

/** Câu hỏi kèm chỉ số bước mang nó. */
interface IndexedPredict {
  step: number;
  predict: StepPrediction;
}

/** Lấy mọi câu hỏi đoán trước theo thứ tự bước. */
function predictsOf(trace: readonly TraceStep[]): IndexedPredict[] {
  return trace.flatMap((s, step) => (s.predict ? [{ step, predict: s.predict }] : []));
}

/** Chuỗi đáp án đúng của câu hỏi (đã trim). */
function correctChoice(p: StepPrediction): string {
  return (p.choices[p.answer] ?? '').trim();
}

/** Chuẩn hóa để so: bỏ backtick, `$`, gộp khoảng trắng, chữ thường. */
function normalize(text: string): string {
  return text
    .replace(/[`$]/g, '')
    .replace(/−/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Đáp án là một số thuần (nguyên, thập phân, âm) sau chuẩn hóa. */
function isPureNumber(text: string): boolean {
  return /^-?\d+(\.\d+)?$/.test(text);
}

/** Kiểu của một đáp án không phải số: thay mọi con số bằng `#`. */
function answerPattern(normalized: string): string {
  return normalized.replace(/\d+(\.\d+)?/g, '#');
}

/**
 * Gom mọi chữ hiển thị trạng thái của một bước thành một chuỗi: mô tả, biến,
 * nhãn đỉnh, phần tử cấu trúc phụ, ô bảng và chú thích bảng.
 */
function stateText(step: TraceStep): string {
  const parts: string[] = [step.description];
  parts.push(...Object.values(step.variables ?? {}));
  parts.push(...Object.values(step.badges ?? {}));
  for (const st of step.structures) {
    for (const item of st.items) {
      parts.push(item.label);
      if (item.value !== undefined) parts.push(item.value);
    }
  }
  for (const row of step.board?.rows ?? []) {
    for (const cell of row.cells) parts.push(cell.value);
  }
  if (step.board?.caption) parts.push(step.board.caption);
  return normalize(parts.join(' \n '));
}

/**
 * Tập các con số xuất hiện trong chuỗi. Mỗi số được thêm cả dạng có dấu `-`
 * đứng trước (nếu có) lẫn dạng không dấu, vì `-` có thể chỉ là dấu trừ trong
 * biểu thức như `i-3`.
 */
function numbersIn(text: string): Set<number> {
  const found = new Set<number>();
  for (const m of text.matchAll(/(-?)(\d+(?:\.\d+)?)/g)) {
    const unsigned = Number(m[2]);
    found.add(unsigned);
    if (m[1] === '-') found.add(-unsigned);
  }
  return found;
}

/** Có chứa từ "bạn" như một từ riêng (không phân biệt hoa thường). */
function hasBan(text: string): boolean {
  return /(^|[^\p{L}\p{N}_])bạn(?=$|[^\p{L}\p{N}_])/iu.test(text.normalize('NFC'));
}

/** Đòi danh sách lỗi rỗng; in đủ từng dòng thay vì để mảng bị cắt gọn. */
function expectNoIssues(issues: readonly string[]): void {
  expect(issues.join('\n'), `${issues.length} lỗi:\n${issues.join('\n')}`).toBe('');
}

describe.each(ids)('câu đoán trước của %s', (topicId) => {
  let trace: TraceStep[];
  let preds: IndexedPredict[];

  beforeAll(async () => {
    const viz = await loadVisualization(topicId);
    if (!viz) throw new Error(`Không nạp được mô phỏng ${topicId}`);
    trace = viz.buildTrace();
    preds = predictsOf(trace);
  });

  it(`có từ ${MIN_PREDICTS} đến ${MAX_PREDICTS} câu`, () => {
    const steps = preds.map((p) => p.step).join(', ');
    const ok = preds.length >= MIN_PREDICTS && preds.length <= MAX_PREDICTS;
    expect(ok, `${topicId}: ${preds.length} câu (ở bước ${steps || 'không có'})`).toBe(
      true,
    );
  });

  it('không có câu ở hai bước liền nhau', () => {
    const bad: string[] = [];
    for (let k = 1; k < preds.length; k++) {
      if (preds[k].step - preds[k - 1].step === 1) {
        bad.push(`${topicId} bước ${preds[k - 1].step} và ${preds[k].step} liền nhau`);
      }
    }
    expectNoIssues(bad);
  });

  it(`không quá ${MAX_SAME_ANSWER} câu cùng đáp án, chỉ số đáp án không đồng loạt`, () => {
    const bad: string[] = [];
    const byAnswer = new Map<string, number[]>();
    for (const { step, predict } of preds) {
      const key = correctChoice(predict);
      byAnswer.set(key, [...(byAnswer.get(key) ?? []), step]);
    }
    for (const [answer, steps] of byAnswer) {
      if (steps.length > MAX_SAME_ANSWER) {
        bad.push(`${topicId}: ${steps.length} câu cùng đáp án "${answer}" (bước ${steps.join(', ')})`);
      }
    }
    // Cùng một kiểu đáp án chỉ khác con số (vd. "Bỏ qua 1", "Bỏ qua 2") cũng là lặp.
    const byPattern = new Map<string, number[]>();
    for (const { step, predict } of preds) {
      const answer = normalize(correctChoice(predict));
      if (isPureNumber(answer)) continue;
      const key = answerPattern(answer);
      byPattern.set(key, [...(byPattern.get(key) ?? []), step]);
    }
    for (const [pattern, steps] of byPattern) {
      if (steps.length > MAX_SAME_ANSWER) {
        bad.push(`${topicId}: ${steps.length} câu cùng kiểu đáp án "${pattern}" (bước ${steps.join(', ')})`);
      }
    }
    if (preds.length >= 3 && new Set(preds.map((p) => p.predict.answer)).size === 1) {
      bad.push(
        `${topicId}: cả ${preds.length} câu đều có answer = ${preds[0].predict.answer}`,
      );
    }
    expectNoIssues(bad);
  });

  it('đáp án số xuất hiện trong trạng thái của bước được hiện', () => {
    const skip = new Set(KNOWN_EXCEPTIONS[topicId] ?? []);
    const bad: string[] = [];
    for (const { step, predict } of preds) {
      if (skip.has(step)) continue;
      const answer = normalize(correctChoice(predict));
      if (!isPureNumber(answer)) continue;
      if (!numbersIn(stateText(trace[step])).has(Number(answer))) {
        bad.push(
          `${topicId} bước ${step}: đáp án "${answer}" không thấy trong bước — ` +
            `"${predict.prompt}" / mô tả: "${trace[step].description}"`,
        );
      }
    }
    expectNoIssues(bad);
  });

  it('lời văn: không xưng "bạn", explain đủ dài, prompt kết thúc bằng "?"', () => {
    const bad: string[] = [];
    for (const { step, predict } of preds) {
      const where = `${topicId} bước ${step}`;
      if (hasBan(predict.prompt)) bad.push(`${where}: prompt có "bạn" — "${predict.prompt}"`);
      if (predict.explain !== undefined) {
        if (hasBan(predict.explain)) {
          bad.push(`${where}: explain có "bạn" — "${predict.explain}"`);
        }
        if ([...predict.explain.trim()].length < MIN_EXPLAIN_LEN) {
          bad.push(`${where}: explain ngắn hơn ${MIN_EXPLAIN_LEN} ký tự — "${predict.explain}"`);
        }
      }
      if (!predict.prompt.trim().endsWith('?')) {
        bad.push(`${where}: prompt không kết thúc bằng "?" — "${predict.prompt}"`);
      }
    }
    expectNoIssues(bad);
  });

  it('không có hai câu trùng prompt', () => {
    const seen = new Map<string, number>();
    const bad: string[] = [];
    for (const { step, predict } of preds) {
      const key = normalize(predict.prompt);
      const first = seen.get(key);
      if (first !== undefined) {
        bad.push(`${topicId} bước ${first} và ${step} trùng prompt — "${predict.prompt}"`);
      } else {
        seen.set(key, step);
      }
    }
    expectNoIssues(bad);
  });
});
