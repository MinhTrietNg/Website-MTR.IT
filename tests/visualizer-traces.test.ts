/**
 * Kiểm tra bất biến của mọi bài mô phỏng trong `src/visualizer/algorithms/`.
 *
 * Danh sách bài lấy qua registry (cùng đường tra theo topicId mà trang dùng),
 * nên thêm file mô phỏng mới là tự được kiểm, không cần sửa test.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { VIZ_LIMITS } from '@/visualizer/constants';
import { listVisualizationIds, loadVisualization } from '@/visualizer/registry';
import type { AlgorithmVisualization, TraceStep } from '@/visualizer/types';

/** Số bài mô phỏng tối thiểu phải phát hiện được. */
const MIN_VIZ_COUNT = 44;

const ids = listVisualizationIds().sort();

/** Các dòng được tô của một bước, luôn ở dạng mảng. */
function linesOf(step: TraceStep): number[] {
  return Array.isArray(step.line) ? step.line : [step.line];
}

/** Gom các chỗ vượt mức khuyến nghị (không làm đỏ test). */
function softLimitIssues(steps: readonly TraceStep[]): string[] {
  const issues: string[] = [];
  let longest = 0;
  let maxRows = 0;
  let maxCols = 0;
  let maxItems = 0;
  for (const s of steps) {
    longest = Math.max(longest, [...s.description].length);
    const rows = s.board?.rows ?? [];
    maxRows = Math.max(maxRows, rows.length);
    for (const r of rows) maxCols = Math.max(maxCols, r.cells.length);
    for (const st of s.structures) maxItems = Math.max(maxItems, st.items.length);
  }
  if (longest > VIZ_LIMITS.stepDescRecommended) {
    issues.push(
      `mô tả bước dài ${longest} ký tự (khuyến nghị ≤ ${VIZ_LIMITS.stepDescRecommended})`,
    );
  }
  if (maxRows > VIZ_LIMITS.boardRowsMax) {
    issues.push(`bảng ${maxRows} hàng (khuyến nghị ≤ ${VIZ_LIMITS.boardRowsMax})`);
  }
  if (maxCols > VIZ_LIMITS.boardColsMax) {
    issues.push(`bảng ${maxCols} cột (khuyến nghị ≤ ${VIZ_LIMITS.boardColsMax})`);
  }
  if (maxItems > VIZ_LIMITS.structItemsMax) {
    issues.push(
      `cấu trúc phụ ${maxItems} phần tử (khuyến nghị ≤ ${VIZ_LIMITS.structItemsMax})`,
    );
  }
  return issues;
}

describe('danh sách mô phỏng', () => {
  it(`tự phát hiện ít nhất ${MIN_VIZ_COUNT} bài mô phỏng`, () => {
    expect(ids.length).toBeGreaterThanOrEqual(MIN_VIZ_COUNT);
  });
});

describe.each(ids)('mô phỏng %s', (topicId) => {
  let viz: AlgorithmVisualization;
  let trace: TraceStep[];
  let lineCount: number;

  beforeAll(async () => {
    const loaded = await loadVisualization(topicId);
    if (!loaded) throw new Error(`Không nạp được mô phỏng ${topicId}`);
    viz = loaded;
    lineCount = viz.code.split('\n').length;
    trace = viz.buildTrace();
  });

  it('id trùng tên file (topicId)', () => {
    expect(viz.id).toBe(topicId);
  });

  it('sinh trace không ném lỗi và có ít nhất một bước', () => {
    expect(() => viz.buildTrace()).not.toThrow();
    expect(Array.isArray(trace)).toBe(true);
    expect(trace.length).toBeGreaterThan(0);
  });

  it('chạy hai lần cho cùng kết quả', () => {
    expect(viz.buildTrace()).toEqual(trace);
  });

  it('mỗi bước có mô tả không rỗng', () => {
    const empty = trace
      .map((s, i) => ({ i, d: s.description }))
      .filter(({ d }) => typeof d !== 'string' || d.trim() === '')
      .map(({ i }) => i);
    expect(empty, `bước có mô tả rỗng: ${empty.join(', ')}`).toEqual([]);
  });

  it('dòng code được tô nằm trong phạm vi code mẫu', () => {
    const bad: string[] = [];
    trace.forEach((s, i) => {
      const lines = linesOf(s);
      if (lines.length === 0) bad.push(`bước ${i}: không tô dòng nào`);
      for (const l of lines) {
        if (!Number.isInteger(l) || l < 1 || l > lineCount) {
          bad.push(`bước ${i}: dòng ${l} (code có ${lineCount} dòng)`);
        }
      }
    });
    expect(bad).toEqual([]);
  });

  it('cảnh bảng có board ở mọi bước', () => {
    if (viz.stage !== 'board') return;
    const missing = trace.flatMap((s, i) => (s.board ? [] : [i]));
    expect(missing, `bước thiếu board: ${missing.join(', ')}`).toEqual([]);
  });

  it('mô tả bước không vượt VIZ_LIMITS.stepDescMax', () => {
    const tooLong = trace
      .map((s, i) => ({ i, n: [...s.description].length }))
      .filter(({ n }) => n > VIZ_LIMITS.stepDescMax)
      .map(({ i, n }) => `bước ${i}: ${n} ký tự`);
    expect(tooLong).toEqual([]);
  });

  it('bước đầu tiên không có câu hỏi đoán trước', () => {
    expect(trace[0]?.predict).toBeUndefined();
  });

  it('câu hỏi đoán trước hợp lệ', () => {
    const bad: string[] = [];
    trace.forEach((s, i) => {
      const p = s.predict;
      if (!p) return;
      if (typeof p.prompt !== 'string' || p.prompt.trim() === '') bad.push(`bước ${i}: prompt rỗng`);
      if ([...p.prompt].length > 200) bad.push(`bước ${i}: prompt dài ${[...p.prompt].length} ký tự`);
      if (p.choices.length < 2 || p.choices.length > 4) {
        bad.push(`bước ${i}: ${p.choices.length} lựa chọn (cần 2–4)`);
      }
      if (new Set(p.choices).size !== p.choices.length) bad.push(`bước ${i}: lựa chọn trùng`);
      if (p.choices.some((c) => c.trim() === '')) bad.push(`bước ${i}: lựa chọn rỗng`);
      if (!Number.isInteger(p.answer) || p.answer < 0 || p.answer >= p.choices.length) {
        bad.push(`bước ${i}: answer ${p.answer} ngoài khoảng`);
      }
    });
    expect(bad).toEqual([]);
  });

  it('báo cảnh báo khi vượt mức khuyến nghị', () => {
    const issues = softLimitIssues(trace);
    if (issues.length > 0) {
      console.warn(`[VIZ_LIMITS] ${topicId}: ${issues.join('; ')}`);
    }
  });
});
