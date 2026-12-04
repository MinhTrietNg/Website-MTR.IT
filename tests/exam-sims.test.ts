/**
 * Mô phỏng riêng của kho đề (`src/visualizer/algorithms/exam-*.ts`): gắn đúng
 * vào subtask của bài thi và chạy ra đúng đáp án của dữ liệu mẫu.
 *
 * Bất biến chung của trace và chất lượng câu đoán do `visualizer-traces.test.ts`
 * và `predict-quality.test.ts` kiểm (chúng duyệt cả registry).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getRoadmap } from '@/content';
import { listExamIds, loadExam, subtaskSim } from '@/content/exams';
import { subjects } from '@/content/subjects';
import { traceFor as bandoTrace } from '@/visualizer/algorithms/exam-bando-dsu';
import { traceFor as gcdsTrace } from '@/visualizer/algorithms/exam-gcds-divisors';
import { traceFor as mcharTrace } from '@/visualizer/algorithms/exam-mchar-dp';
import { traceFor as narrTrace } from '@/visualizer/algorithms/exam-narr-window';
import { traceFor as rectTrace } from '@/visualizer/algorithms/exam-rectpoints-sweep';
import { traceFor as treeTrace } from '@/visualizer/algorithms/exam-tree-heavy';
import { listVisualizationIds, loadVisualization } from '@/visualizer/registry';
import type { AlgorithmVisualization, TraceStep } from '@/visualizer/types';

/** Giới hạn của brief: mô tả bước ngắn, 2–4 điểm dừng đoán bước kế. */
const DESC_MAX = 160;
const PREDICT_MIN = 2;
const PREDICT_MAX = 4;
/** Chú thích bảng hiện trên một dòng; dài hơn mức này thì bị cắt ở màn 360px. */
const CAPTION_MAX = 50;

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

  it(`chú thích bảng không quá ${CAPTION_MAX} ký tự`, () => {
    const tooLong = [...new Set(trace.map((s) => s.board?.caption ?? ''))]
      .filter((c) => [...c].length > CAPTION_MAX)
      .map((c) => `${[...c].length} ký tự: ${c}`);
    expect(tooLong).toEqual([]);
  });

  it(`có ${PREDICT_MIN}–${PREDICT_MAX} điểm dừng đoán bước kế, câu nào cũng có giải thích`, () => {
    const preds = trace.flatMap((s) => (s.predict ? [s.predict] : []));
    expect(preds.length).toBeGreaterThanOrEqual(PREDICT_MIN);
    expect(preds.length).toBeLessThanOrEqual(PREDICT_MAX);
    expect(preds.filter((p) => !p.explain)).toEqual([]);
  });
});

/** Sinh số giả ngẫu nhiên có hạt giống cố định, để test chạy lần nào cũng như nhau. */
function rng(seed: number): (n: number) => number {
  let x = seed >>> 0;
  return (n) => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return Math.floor((x / 2 ** 32) * n);
  };
}

/** Giá trị số của một hàng trong bảng ở một bước. */
function rowValues(step: TraceStep, label: string): number[] {
  const row = step.board?.rows.find((r) => r.label === label);
  if (!row) throw new Error(`Không có hàng ${label}`);
  return row.cells.map((c) => Number(c.value));
}

describe('trang bài thi chọn cách hiện mô phỏng', () => {
  it('id trùng chủ đề thì dẫn link, không hiện nút mô phỏng', () => {
    const { topic, simId } = subtaskSim({ visualization: 'prefix-sums' });
    expect(topic?.href).toBe('/hoc/algo-basics/prefix-sums');
    expect(simId).toBeNull();
  });

  it('id riêng của kho đề thì chạy trong bậc thang, không dẫn link', () => {
    expect(subtaskSim({ visualization: 'exam-bando-dsu' })).toEqual({
      topic: null,
      simId: 'exam-bando-dsu',
    });
  });

  it('không khai báo hoặc id không có file thì không hiện gì', () => {
    expect(subtaskSim({})).toEqual({ topic: null, simId: null });
    expect(subtaskSim({ visualization: 'khong-co-mo-phong' })).toEqual({
      topic: null,
      simId: null,
    });
  });
});

describe('Chữ M: quy hoạch động khớp vét cạn', () => {
  /** Đúng bốn đoạn nghiêm ngặt lên, xuống, lên, xuống (đổi chiều đúng ba lần). */
  const isM = (v: number[]): boolean => {
    let turns = 0;
    for (let k = 1; k < v.length; k++) {
      if (v[k] === v[k - 1]) return false;
      const up = v[k] > v[k - 1];
      if (k === 1) {
        if (!up) return false;
      } else if (up !== (turns % 2 === 0)) {
        turns++;
      }
    }
    return turns === 3;
  };
  /** Chữ M dài nhất, thử mọi cách chọn cây. */
  const brute = (h: number[]): number => {
    let best = 0;
    for (let mask = 1; mask < 1 << h.length; mask++) {
      const v = h.filter((_, k) => (mask >> k) & 1);
      if (v.length > best && isM(v)) best = v.length;
    }
    return best;
  };
  const ansOf = (h: number[]): number => {
    const trace = mcharTrace(h);
    return Number(trace[trace.length - 1].variables?.ans);
  };

  it('ba ví dụ của đề và hai ca bẫy trong bậc thang', () => {
    expect(ansOf([1, 1, 2, 1, 2, 1])).toBe(5);
    expect(ansOf([1, 2, 1, 2])).toBe(0);
    expect(ansOf([3, 2, 1, 2, 1, 3, 1])).toBe(5);
    expect(ansOf([1, 2, 1, 2, 1])).toBe(5);
  });

  it('dữ liệu mẫu của mô phỏng', async () => {
    const viz = await loadVisualization('exam-mchar-dp');
    const trace = viz?.buildTrace() ?? [];
    const last = trace[trace.length - 1];
    const h = rowValues(last, 'h');
    expect(brute(h)).toBeGreaterThan(0);
    expect(Number(last.variables?.ans)).toBe(brute(h));
  });

  it('200 dãy ngẫu nhiên dài 1 đến 11, độ cao nhỏ để hay trùng nhau', () => {
    const rand = rng(20240901);
    const bad: string[] = [];
    for (let t = 0; t < 200; t++) {
      const n = 1 + rand(11);
      const top = 2 + rand(5);
      const h = Array.from({ length: n }, () => 1 + rand(top));
      const got = ansOf(h);
      const want = brute(h);
      if (got !== want) bad.push(`h = (${h.join(', ')}): mô phỏng ${got}, vét cạn ${want}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Bản đồ cổ: DSU khớp cách trâu', () => {
  /**
   * Cách trâu của subtask 1, viết độc lập với file mô phỏng: lưu vị trí của từng
   * nếp gấp và dời cả phần bị lật sau mỗi lần gấp.
   */
  const brute = (n: number, folds: number[]): number[] => {
    const pos = Array.from({ length: n + 1 }, (_, c) => c);
    let lo = 0;
    let hi = n;
    for (const x of folds) {
      const q = pos[x];
      const left = q - lo <= hi - q;
      for (let c = 0; c <= n; c++) {
        if (left ? pos[c] < q : pos[c] > q) pos[c] = 2 * q - pos[c];
      }
      if (left) lo = q;
      else hi = q;
    }
    const out: number[] = [];
    for (let p = lo; p <= hi; p++) out.push(pos.filter((v) => v === p).length);
    return out;
  };
  /** Số nếp ở từng vị trí còn trên dải và số vị trí đã lật, đọc từ bước cuối. */
  const run = (n: number, folds: number[]): { strip: number[]; flipped: number } => {
    const trace = bandoTrace(n, folds);
    const last = trace[trace.length - 1];
    const cnt = rowValues(last, 'cnt');
    const lo = Number(last.variables?.lo);
    const hi = Number(last.variables?.hi);
    return { strip: cnt.slice(lo, hi + 1), flipped: Number(last.variables?.['đã lật']) };
  };

  it('ví dụ của đề: N = 7, gấp tại nếp 3 rồi nếp 2', () => {
    expect(run(7, [3, 2]).strip).toEqual([2, 3, 2, 1]);
  });

  it('dữ liệu mẫu của mô phỏng ra 5 4', () => {
    expect(run(8, [3, 1, 3, 2]).strip).toEqual([5, 4]);
  });

  it('gấp ở mép và gấp lặp lại cùng một nếp không đổi dải', () => {
    expect(run(4, [0, 4, 0]).strip).toEqual([1, 1, 1, 1, 1]);
    expect(run(6, [2, 2, 2]).strip).toEqual(brute(6, [2, 2, 2]));
  });

  it('300 dãy gấp ngẫu nhiên, có dãy dài và nếp lặp lại', () => {
    const rand = rng(77);
    const bad: string[] = [];
    for (let t = 0; t < 300; t++) {
      const n = 1 + rand(t % 3 === 0 ? 40 : 10);
      const k = 1 + rand(t % 3 === 0 ? 30 : 8);
      // Một phần ba số ca chỉ gấp quanh vài nếp để nếp lặp lại và chuỗi par dài.
      const pool = t % 3 === 1 ? 1 + rand(3) : n + 1;
      const folds = Array.from({ length: k }, () => rand(Math.min(pool, n + 1)));
      const { strip, flipped } = run(n, folds);
      const want = brute(n, folds);
      if (strip.join(' ') !== want.join(' ')) {
        bad.push(`N = ${n}, gấp (${folds.join(', ')}): DSU ${strip.join(' ')}, trâu ${want.join(' ')}`);
      }
      // Khấu hao: mỗi vị trí bị lật nhiều nhất một lần, dù gấp bao nhiêu lần.
      if (flipped > n) bad.push(`N = ${n}, gấp (${folds.join(', ')}): lật ${flipped} vị trí`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Giá trị GCDS: gom theo ước khớp định nghĩa', () => {
  /** f(u, v) theo đúng định nghĩa: thử mọi d và cộng tích hai thương. */
  const f = (u: number, v: number): number => {
    let s = 0;
    for (let d = 1; d <= Math.min(u, v); d++) {
      if (u % d === 0 && v % d === 0) s += (u / d) * (v / d);
    }
    return s;
  };
  /** Các dòng cần in, tính lại cả dãy sau mỗi cập nhật (cách của subtask 1). */
  const brute = (a0: number[], ups: [number, number][]): number[] => {
    const a = [...a0];
    const gcds = (): number => {
      let s = 0;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) s += f(a[i], a[j]);
      return s;
    };
    const out = [gcds()];
    for (const [x, y] of ups) {
      a[x - 1] = y;
      out.push(gcds());
    }
    return out;
  };
  const printedBy = (a: number[], ups: [number, number][]): number[] => {
    const trace = gcdsTrace(a, ups);
    return (trace[trace.length - 1].variables?.['đã in'] ?? '').split(' ').map(Number);
  };

  it('dữ liệu mẫu của mô phỏng in 55 rồi 41', async () => {
    const viz = await loadVisualization('exam-gcds-divisors');
    const trace = viz?.buildTrace() ?? [];
    const last = trace[trace.length - 1];
    expect(last.variables?.['đã in']).toBe('55 41');
    expect(brute([4, 6, 2], [[1, 3]])).toEqual([55, 41]);
    // Cột S[1] cuối cùng là tổng các phần tử đang có: 3 + 6 + 2.
    expect(rowValues(last, 'S')[0]).toBe(11);
  });

  it('dãy một phần tử, giá trị 1 và cập nhật về đúng giá trị cũ', () => {
    expect(printedBy([7], [[1, 1]])).toEqual([0, 0]);
    expect(printedBy([1, 1, 1], [[2, 1], [3, 5]])).toEqual(brute([1, 1, 1], [[2, 1], [3, 5]]));
  });

  it('200 dãy ngẫu nhiên kèm cập nhật, giá trị nhỏ để hay có ước chung', () => {
    const rand = rng(5150);
    const bad: string[] = [];
    for (let t = 0; t < 200; t++) {
      const n = 1 + rand(7);
      const top = 2 + rand(t % 2 === 0 ? 12 : 40);
      const a = Array.from({ length: n }, () => 1 + rand(top));
      const ups = Array.from({ length: rand(5) }, (): [number, number] => [1 + rand(n), 1 + rand(top)]);
      const got = printedBy(a, ups);
      const want = brute(a, ups);
      if (got.join(' ') !== want.join(' ')) {
        bad.push(`a = (${a.join(', ')}), cập nhật ${JSON.stringify(ups)}: ${got.join(' ')} / ${want.join(' ')}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('Phủ điểm: đường quét khớp cách thử mọi góc', () => {
  type P = [number, number];
  /** Thử mọi cạnh phải X là hoành độ một điểm, mọi cạnh trên Y là tung độ một điểm. */
  const brute = (w: number, h: number, pts: P[]): number => {
    let best = 0;
    for (const [X] of pts) {
      for (const [, Y] of pts) {
        const c = pts.filter(([x, y]) => X - w <= x && x <= X && Y - h <= y && y <= Y).length;
        best = Math.max(best, c);
      }
    }
    return best;
  };
  const bestOf = (w: number, h: number, pts: P[]): number => {
    const trace = rectTrace(w, h, pts);
    return Number(trace[trace.length - 1].variables?.best);
  };

  it('dữ liệu mẫu ra 3, góc tối ưu không trùng điểm nào', async () => {
    const viz = await loadVisualization('exam-rectpoints-sweep');
    const trace = viz?.buildTrace() ?? [];
    const last = trace[trace.length - 1];
    expect(Number(last.variables?.best)).toBe(3);
    const sample: P[] = [[6, 5], [3, 3], [8, 4], [4, 2], [7, 6], [5, 1]];
    expect(brute(2, 2, sample)).toBe(3);
    expect(last.description).toContain('không trùng điểm nào');
  });

  it('điểm trùng nhau, điểm nằm trên biên và một điểm duy nhất', () => {
    expect(bestOf(1, 1, [[5, 5]])).toBe(1);
    expect(bestOf(1, 1, [[2, 2], [2, 2], [3, 3], [1, 1]])).toBe(brute(1, 1, [[2, 2], [2, 2], [3, 3], [1, 1]]));
    // Bốn điểm vừa khít mảnh 3 × 2, hai điểm nằm đúng trên cạnh trái và cạnh dưới.
    const edge: P[] = [[2, 5], [5, 7], [5, 5], [9, 4], [4, 6]];
    expect(brute(3, 2, edge)).toBe(4);
    expect(bestOf(3, 2, edge)).toBe(4);
  });

  it('200 bộ điểm ngẫu nhiên, tọa độ nhỏ để hay trùng và hay chạm biên', () => {
    const rand = rng(31337);
    const bad: string[] = [];
    for (let t = 0; t < 200; t++) {
      const n = 1 + rand(9);
      const c = 2 + rand(t % 2 === 0 ? 6 : 15);
      const pts = Array.from({ length: n }, (): P => [1 + rand(c), 1 + rand(c)]);
      const w = 1 + rand(4);
      const h = 1 + rand(4);
      const got = bestOf(w, h, pts);
      const want = brute(w, h, pts);
      if (got !== want) bad.push(`w = ${w}, h = ${h}, ${JSON.stringify(pts)}: quét ${got}, thử ${want}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Dãy đẹp: hai con trỏ khớp cách thử mọi cách cắt', () => {
  /** Số lần tráo đổi của đoạn, làm đúng như đề: tìm cặp kề nhau đầu tiên bị ngược. */
  const swaps = (seg: number[]): number => {
    const b = [...seg];
    let cnt = 0;
    for (;;) {
      const i = b.findIndex((v, j) => j + 1 < b.length && v > b[j + 1]);
      if (i < 0) return cnt;
      [b[i], b[i + 1]] = [b[i + 1], b[i]];
      cnt++;
    }
  };
  /** Thử mọi tập vị trí cắt, đếm cách chia mà đoạn nào cũng không quá k lần tráo. */
  const brute = (a: number[], k: number): number => {
    let ways = 0;
    for (let mask = 0; mask < 1 << (a.length - 1); mask++) {
      let start = 0;
      let ok = true;
      for (let i = 0; i < a.length && ok; i++) {
        if (i === a.length - 1 || (mask >> i) & 1) {
          if (swaps(a.slice(start, i + 1)) > k) ok = false;
          start = i + 1;
        }
      }
      if (ok) ways++;
    }
    return ways;
  };
  const dpOf = (a: number[], k: number): number => {
    const trace = narrTrace(a, k);
    const dp = rowValues(trace[trace.length - 1], 'dp');
    return dp[a.length];
  };

  it('dữ liệu mẫu ra 26 và cửa sổ cuối bắt đầu ở l = 3', async () => {
    const viz = await loadVisualization('exam-narr-window');
    const trace = viz?.buildTrace() ?? [];
    const last = trace[trace.length - 1];
    expect(rowValues(last, 'dp')[6]).toBe(26);
    expect(brute([2, 4, 1, 3, 3, 2], 2)).toBe(26);
    expect(last.variables?.l).toBe('3');
  });

  it('dãy đã tăng, dãy giảm hẳn và dãy toàn số bằng nhau', () => {
    expect(dpOf([1, 2, 3, 4], 1)).toBe(8);
    expect(dpOf([5, 4, 3, 2, 1], 1)).toBe(brute([5, 4, 3, 2, 1], 1));
    expect(dpOf([2, 2, 2], 1)).toBe(4);
  });

  it('200 dãy ngẫu nhiên, giá trị nhỏ để hay trùng nhau', () => {
    const rand = rng(424242);
    const bad: string[] = [];
    for (let t = 0; t < 200; t++) {
      const n = 1 + rand(9);
      const a = Array.from({ length: n }, () => rand(t % 2 === 0 ? 4 : 20) - 2);
      const k = 1 + rand(t % 3 === 0 ? 3 : 12);
      const got = dpOf(a, k);
      const want = brute(a, k);
      if (got !== want) bad.push(`a = (${a.join(', ')}), k = ${k}: hai con trỏ ${got}, thử ${want}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Số ước trên cây con: chuỗi nặng khớp cách đếm trực tiếp', () => {
  type E = [number, number];
  /** Số ước của tích các số trên cây con gốc u, cộng số mũ của từng số nguyên tố. */
  const brute = (n: number, a: number[], edges: E[]): number[] => {
    const adj: number[][] = Array.from({ length: n + 1 }, () => []);
    for (const [u, v] of edges) {
      adj[u].push(v);
      adj[v].push(u);
    }
    const out = new Array<number>(n + 1).fill(0);
    const collect = (u: number, from: number, exp: Map<number, number>): void => {
      let x = a[u - 1];
      for (let p = 2; x > 1; p++) {
        while (x % p === 0) {
          exp.set(p, (exp.get(p) ?? 0) + 1);
          x /= p;
        }
      }
      for (const w of adj[u]) if (w !== from) collect(w, u, exp);
    };
    const parent = new Array<number>(n + 1).fill(0);
    const stack = [1];
    const seen = new Set([1]);
    while (stack.length > 0) {
      const u = stack.pop() as number;
      for (const w of adj[u]) {
        if (!seen.has(w)) {
          seen.add(w);
          parent[w] = u;
          stack.push(w);
        }
      }
    }
    for (let u = 1; u <= n; u++) {
      const exp = new Map<number, number>();
      collect(u, parent[u], exp);
      out[u] = [...exp.values()].reduce((s, e) => s * (e + 1), 1);
    }
    return out.slice(1);
  };
  /** ans theo đỉnh 1..n và số lần gọi addValue, đọc từ bước cuối. */
  const run = (n: number, a: number[], edges: E[]): { ans: number[]; adds: number } => {
    const trace = treeTrace(n, a, edges);
    const last = trace[trace.length - 1];
    // Nhãn cột là số đỉnh, xếp theo tin.
    const ver = (last.board?.colLabels ?? []).map(Number);
    const vals = rowValues(last, 'ans');
    const ans = new Array<number>(n).fill(0);
    ver.forEach((v, t) => {
      ans[v - 1] = vals[t];
    });
    return { ans, adds: Number(last.variables?.['lần thêm']) };
  };

  it('dữ liệu mẫu của mô phỏng', async () => {
    const viz = await loadVisualization('exam-tree-heavy');
    const trace = viz?.buildTrace() ?? [];
    const last = trace[trace.length - 1];
    const edges: E[] = [[1, 2], [1, 3], [2, 7], [3, 4], [3, 5], [4, 6]];
    const a = [2, 3, 5, 4, 6, 6, 10];
    const want = brute(7, a, edges);
    expect(want).toEqual([84, 8, 30, 8, 4, 4, 4]);
    expect(run(7, a, edges).ans).toEqual(want);
    // Cột theo tin: 1, 2, 7, 3, 4, 6, 5.
    expect(rowValues(last, 'ans')).toEqual([84, 8, 4, 30, 8, 4, 4]);
    expect(last.variables?.['lần thêm']).toBe('10');
  });

  it('một đỉnh, đường thẳng có gốc ở giữa và số 1 trên đỉnh', () => {
    expect(run(1, [12], []).ans).toEqual([6]);
    const line: E[] = [[3, 1], [1, 4], [4, 2]];
    expect(run(4, [10, 1, 8, 15], line).ans).toEqual(brute(4, [10, 1, 8, 15], line));
  });

  it('200 cây ngẫu nhiên, cạnh viết theo thứ tự và chiều bất kỳ', () => {
    const rand = rng(8080);
    const bad: string[] = [];
    for (let t = 0; t < 200; t++) {
      const n = 1 + rand(11);
      const label = Array.from({ length: n }, (_, i) => i + 1);
      // Đổi nhãn ngẫu nhiên cho các đỉnh khác gốc.
      for (let i = n - 1; i > 1; i--) {
        const j = 1 + rand(i);
        [label[i], label[j]] = [label[j], label[i]];
      }
      const edges: E[] = [];
      for (let i = 1; i < n; i++) {
        const p = rand(i);
        edges.push(rand(2) ? [label[p], label[i]] : [label[i], label[p]]);
      }
      for (let i = edges.length - 1; i > 0; i--) {
        const j = rand(i + 1);
        [edges[i], edges[j]] = [edges[j], edges[i]];
      }
      const a = Array.from({ length: n }, () => 1 + rand(t % 2 === 0 ? 12 : 60));
      const { ans, adds } = run(n, a, edges);
      const want = brute(n, a, edges);
      if (ans.join(' ') !== want.join(' ')) {
        bad.push(`n = ${n}, a = (${a.join(', ')}), cạnh ${JSON.stringify(edges)}: ${ans.join(' ')} / ${want.join(' ')}`);
      }
      // Mỗi đỉnh bị thêm lại nhiều nhất log2(n) lần ngoài lần ở chuỗi của nó.
      if (adds > n * (1 + Math.floor(Math.log2(n)))) bad.push(`n = ${n}: gọi addValue ${adds} lần`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Biến đổi bảng: đáp án của hai bảng mẫu', () => {
  it('bảng đầu về 0 hết, bảng ví dụ 2 còn ô lệch', async () => {
    const viz = await loadVisualization('exam-board-corner');
    if (!viz) throw new Error('Không nạp được mô phỏng exam-board-corner');
    const trace = viz.buildTrace();
    const wrong = (s: TraceStep): number =>
      (s.board?.rows ?? []).flatMap((r) => r.cells).filter((c) => c.value === '1').length;
    const yes = trace.find((s) => s.description.includes('In YES'));
    const no = trace[trace.length - 1];
    expect(yes && wrong(yes)).toBe(0);
    expect(yes?.structures[0].items.map((i) => i.label)).toEqual(['1 1', '1 3', '2 2']);
    expect(no.description).toContain('in NO');
    expect(wrong(no)).toBe(2);
  });
});
