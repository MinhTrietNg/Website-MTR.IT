/**
 * Mô phỏng riêng của kho đề (`src/visualizer/algorithms/exam-*.ts`): gắn đúng
 * vào subtask của bài thi và chạy ra đúng đáp án của dữ liệu mẫu.
 *
 * Bất biến chung của trace và chất lượng câu đoán do `visualizer-traces.test.ts`
 * và `predict-quality.test.ts` kiểm (chúng duyệt cả registry).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getRoadmap } from '@/content';
import { listExamIds, loadExam } from '@/content/exams';
import { subjects } from '@/content/subjects';
import { listVisualizationIds, loadVisualization } from '@/visualizer/registry';
import type { AlgorithmVisualization, TraceStep } from '@/visualizer/types';

/** Giới hạn của brief: mô tả bước ngắn, 2–4 điểm dừng đoán bước kế. */
const DESC_MAX = 160;
const PREDICT_MIN = 2;
const PREDICT_MAX = 4;

const topicIds = new Set(
  subjects.flatMap((s) => getRoadmap(s.id).topics.map((t) => t.id)),
);
const vizIds = new Set(listVisualizationIds());
const examSimIds = [...vizIds].filter((id) => id.startsWith('exam-')).sort();

/** Chỗ gắn mô phỏng: id mô phỏng -> các "bài/subtask" khai báo nó. */
const usedBy = new Map<string, string[]>();

beforeAll(async () => {
  for (const examId of listExamIds()) {
    const exam = await loadExam(examId);
    if (!exam) throw new Error(`Không nạp được bài ${examId}`);
    for (const st of exam.subtasks) {
      if (!st.visualization) continue;
      usedBy.set(st.visualization, [
        ...(usedBy.get(st.visualization) ?? []),
        `${examId}/${st.id}`,
      ]);
    }
  }
});

describe('gắn mô phỏng vào bài thi', () => {
  it('mọi id mô phỏng khai báo ở subtask đều có file mô phỏng', () => {
    const missing = [...usedBy].filter(([id]) => !vizIds.has(id)).map(([id, at]) => `${id} (${at})`);
    expect(missing).toEqual([]);
  });

  it('id mô phỏng riêng của kho đề không trùng id chủ đề nào', () => {
    expect(examSimIds.filter((id) => topicIds.has(id))).toEqual([]);
  });

  it('mỗi mô phỏng riêng được gắn vào đúng một subtask', () => {
    expect(examSimIds.length).toBeGreaterThan(0);
    const bad = examSimIds
      .map((id) => ({ id, at: usedBy.get(id) ?? [] }))
      .filter(({ at }) => at.length !== 1)
      .map(({ id, at }) => `${id}: ${at.length} chỗ gắn (${at.join(', ')})`);
    expect(bad).toEqual([]);
  });
});

describe.each(examSimIds)('mô phỏng kho đề %s', (id) => {
  let viz: AlgorithmVisualization;
  let trace: TraceStep[];

  beforeAll(async () => {
    const loaded = await loadVisualization(id);
    if (!loaded) throw new Error(`Không nạp được mô phỏng ${id}`);
    viz = loaded;
    trace = viz.buildTrace();
  });

  it('là cảnh bảng, không có ô nhập dữ liệu riêng', () => {
    expect(viz.stage).toBe('board');
    expect(viz.input).toBeUndefined();
  });

  it(`mô tả bước không quá ${DESC_MAX} ký tự`, () => {
    const tooLong = trace
      .map((s, i) => ({ i, n: [...s.description].length }))
      .filter(({ n }) => n > DESC_MAX)
      .map(({ i, n }) => `bước ${i}: ${n} ký tự`);
    expect(tooLong).toEqual([]);
  });

  it(`có ${PREDICT_MIN}–${PREDICT_MAX} điểm dừng đoán bước kế, câu nào cũng có giải thích`, () => {
    const preds = trace.flatMap((s) => (s.predict ? [s.predict] : []));
    expect(preds.length).toBeGreaterThanOrEqual(PREDICT_MIN);
    expect(preds.length).toBeLessThanOrEqual(PREDICT_MAX);
    expect(preds.filter((p) => !p.explain)).toEqual([]);
  });
});

/** Biến theo dõi ở bước cuối của một mô phỏng. */
async function finalStep(id: string): Promise<TraceStep> {
  const viz = await loadVisualization(id);
  if (!viz) throw new Error(`Không nạp được mô phỏng ${id}`);
  const trace = viz.buildTrace();
  return trace[trace.length - 1];
}

/** Giá trị số của một hàng trong bảng ở một bước. */
function rowValues(step: TraceStep, label: string): number[] {
  const row = step.board?.rows.find((r) => r.label === label);
  if (!row) throw new Error(`Không có hàng ${label}`);
  return row.cells.map((c) => Number(c.value));
}

describe('đáp án của dữ liệu mẫu', () => {
  it('Chữ M: ans khớp với vét cạn mọi cách chọn cây', async () => {
    const last = await finalStep('exam-mchar-dp');
    const h = rowValues(last, 'h');
    /** Đúng bốn đoạn nghiêm ngặt lên, xuống, lên, xuống (đổi chiều đúng ba lần). */
    const isM = (v: number[]): boolean => {
      let seg = 0;
      for (let k = 1; k < v.length; k++) {
        if (v[k] === v[k - 1]) return false;
        const up = v[k] > v[k - 1];
        const wantUp = seg % 2 === 0;
        if (k === 1) {
          if (!up) return false;
        } else if (up !== wantUp) {
          seg++;
        }
      }
      return v.length >= 5 && seg === 3;
    };
    let best = 0;
    for (let mask = 1; mask < 1 << h.length; mask++) {
      const v = h.filter((_, k) => (mask >> k) & 1);
      if (isM(v)) best = Math.max(best, v.length);
    }
    expect(best).toBeGreaterThan(0);
    expect(Number(last.variables?.ans)).toBe(best);
  });

  it('Bản đồ cổ: tổng số nếp trên dải bằng N + 1', async () => {
    const last = await finalStep('exam-bando-dsu');
    const cnt = rowValues(last, 'cnt');
    const lo = Number(last.variables?.lo);
    const hi = Number(last.variables?.hi);
    const onStrip = cnt.slice(lo, hi + 1);
    expect(onStrip.reduce((s, x) => s + x, 0)).toBe(cnt.length);
    // Số vị trí bị lật qua mọi lần gấp không vượt N (lập luận khấu hao).
    expect(Number(last.variables?.['đã lật'])).toBeLessThanOrEqual(cnt.length - 1);
  });

  it('Biến đổi bảng: bảng đầu về 0 hết, bảng ví dụ 2 còn ô lệch', async () => {
    const viz = await loadVisualization('exam-board-corner');
    if (!viz) throw new Error('Không nạp được mô phỏng exam-board-corner');
    const trace = viz.buildTrace();
    const wrong = (s: TraceStep): number =>
      (s.board?.rows ?? []).flatMap((r) => r.cells).filter((c) => c.value === '1').length;
    const yes = trace.find((s) => s.description.includes('In YES'));
    const no = trace[trace.length - 1];
    expect(yes && wrong(yes)).toBe(0);
    expect(no.description).toContain('in NO');
    expect(wrong(no)).toBeGreaterThan(0);
  });
});
