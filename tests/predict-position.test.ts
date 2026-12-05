/**
 * Phân bố vị trí đáp án đúng của mọi câu "đoán bước kế" (`TraceStep.predict`).
 *
 * Nếu đáp án đúng dồn vào một vị trí (ví dụ luôn là lựa chọn đầu), học sinh đoán
 * theo vị trí thay vì theo thuật toán. Test in bảng phân bố theo vị trí A–D (gộp
 * mọi câu và tách theo số lựa chọn), rồi báo những vị trí chiếm dưới
 * `MIN_SHARE` hoặc trên `MAX_SHARE` số câu có vị trí đó (câu ba lựa chọn không
 * có vị trí D nên không tính vào mẫu số của D).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { listVisualizationIds, loadVisualization } from '@/visualizer/registry';
import type { StepPrediction } from '@/visualizer/types';

/** Tỉ lệ tối thiểu và tối đa cho một vị trí đáp án đúng. */
const MIN_SHARE = 0.1;
const MAX_SHARE = 0.45;

/**
 * `true`: vi phạm làm test đỏ. Chuyển `false` (chỉ in cảnh báo) nếu cần tạm
 * chấp nhận dữ liệu lệch trong lúc chờ sửa nội dung.
 */
const STRICT = true;

/**
 * Nhóm được so với ngưỡng: gộp mọi câu và từng nhóm 3, 4 lựa chọn. Nhóm hai
 * lựa chọn không áp ngưỡng vì một trong hai vị trí luôn chiếm ít nhất 50 %.
 */
const CHECKED_GROUPS = new Set(['tất cả', '3 lựa chọn', '4 lựa chọn']);

const LETTERS = ['A', 'B', 'C', 'D'];

/** Câu hỏi kèm mô phỏng chứa nó. */
interface Located {
  topicId: string;
  predict: StepPrediction;
}

/** Một dòng của bảng phân bố. */
interface Row {
  group: string;
  total: number;
  counts: number[];
}

/**
 * Đếm vị trí đáp án đúng.
 *
 * Parameters
 * ----------
 * preds : Located[]
 *     Các câu cần đếm.
 * group : string
 *     Nhãn của dòng trong bảng.
 *
 * Returns
 * -------
 * Row
 *     Số câu theo từng vị trí A–D.
 */
function countPositions(preds: Located[], group: string): Row {
  const counts = [0, 0, 0, 0];
  for (const { predict } of preds) counts[predict.answer] += 1;
  return { group, total: preds.length, counts };
}

/**
 * Vi phạm ngưỡng trong một dòng. Mẫu số của vị trí `i` là số câu có ít nhất
 * `i + 1` lựa chọn, để câu hai lựa chọn không kéo tỉ lệ của C, D xuống.
 */
function violations(row: Row, preds: Located[]): string[] {
  const out: string[] = [];
  row.counts.forEach((count, i) => {
    const base = preds.filter((p) => p.predict.choices.length > i).length;
    if (base === 0) return;
    const share = count / base;
    if (share < MIN_SHARE || share > MAX_SHARE) {
      out.push(
        `${row.group}: vị trí ${LETTERS[i]} = ${count}/${base} ` +
          `(${(share * 100).toFixed(1)} %)`,
      );
    }
  });
  return out;
}

/** Bảng chữ có cột căn phải, in ra console. */
function formatTable(rows: Row[]): string {
  const head = ['nhóm', 'số câu', ...LETTERS];
  const body = rows.map((r) => [
    r.group,
    String(r.total),
    ...r.counts.map((c) => (r.total ? `${c} (${((c / r.total) * 100).toFixed(0)}%)` : '0')),
  ]);
  const widths = head.map((h, i) => Math.max(h.length, ...body.map((b) => b[i].length)));
  const line = (cells: string[]) => cells.map((c, i) => c.padStart(widths[i])).join(' | ');
  return [line(head), ...body.map(line)].join('\n');
}

describe('vị trí đáp án đúng của câu đoán bước kế', () => {
  const all: Located[] = [];

  beforeAll(async () => {
    for (const topicId of listVisualizationIds().sort()) {
      const viz = await loadVisualization(topicId);
      if (!viz) throw new Error(`Không nạp được mô phỏng ${topicId}`);
      for (const step of viz.buildTrace()) {
        if (step.predict) all.push({ topicId, predict: step.predict });
      }
    }
  });

  it('in bảng phân bố và báo vị trí lệch ngưỡng', () => {
    expect(all.length).toBeGreaterThan(0);
    const groups: [string, Located[]][] = [['tất cả', all]];
    for (const n of [2, 3, 4]) {
      const sub = all.filter((p) => p.predict.choices.length === n);
      if (sub.length) groups.push([`${n} lựa chọn`, sub]);
    }
    const rows = groups.map(([name, preds]) => countPositions(preds, name));
    console.log(`Phân bố vị trí đáp án đúng (${all.length} câu):\n${formatTable(rows)}`);

    const found = groups.flatMap(([name, preds], i) =>
      CHECKED_GROUPS.has(name) ? violations(rows[i], preds) : [],
    );
    if (found.length) {
      console.warn(
        `Vị trí đáp án lệch ngưỡng ${MIN_SHARE * 100}–${MAX_SHARE * 100} %:\n` +
          found.join('\n'),
      );
    }
    if (STRICT) expect(found).toEqual([]);
  });
});
