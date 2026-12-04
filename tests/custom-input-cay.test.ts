/**
 * "Dữ liệu của em" của nhóm mô phỏng cây và cấu trúc dữ liệu: Fenwick, segment
 * tree (thường và lazy), merge sort tree, LCA, HLD, trie.
 *
 * Mỗi mô phỏng được kiểm ba việc: trace mẫu (không truyền input) giữ nguyên như
 * trước khi có ô nhập; dữ liệu sai bị chặn với lời giải thích đúng loại lỗi; kết
 * quả thuật toán với dữ liệu ngẫu nhiên hợp lệ khớp một bản tính độc lập viết
 * ngay trong file này (không gọi lại code của mô phỏng).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { LAYOUT, layoutQuality } from '@/visualizer/algorithms-shared/layout';
import { VIZ_LIMITS } from '@/visualizer/constants';
import { defaultRaw, defaultValues, validateInput } from '@/visualizer/customInput';
import { loadVisualization } from '@/visualizer/registry';
import type {
  AlgorithmVisualization,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '@/visualizer/types';

const IDS = [
  'fenwick-tree',
  'segment-tree',
  'segment-tree-lazy',
  'merge-sort-tree',
  'lca',
  'heavy-light-decomposition',
  'trie',
] as const;
type Id = (typeof IDS)[number];

/** Số bộ dữ liệu ngẫu nhiên cho mỗi mô phỏng. */
const RUNS = 120;

/**
 * Trace mẫu chụp từ nhánh dev TRƯỚC khi bảy mô phỏng này nhận dữ liệu riêng: số
 * bước, băm FNV-1a của toàn bộ trace và đáp án các câu "đoán bước kế".
 */
const SAMPLE_TRACE: Record<Id, { steps: number; hash: string; answers: string[] }> = {
  'fenwick-tree': { steps: 37, hash: '252d42aa', answers: ['8', '13', '0', '39'] },
  'segment-tree': {
    steps: 43,
    hash: '1d8f9e74',
    answers: ['Lấy luôn t[5] = 5', 'Chia đôi, hỏi cả hai con', 'Trả về 0 (nằm ngoài)', 'Nút 6', '23'],
  },
  'segment-tree-lazy': {
    steps: 48,
    hash: '59db3260',
    answers: ['13', 'Giao một phần: push rồi xuống hai con', 'Đẩy lz[5] = 2 xuống hai con', '4'],
  },
  'merge-sort-tree': {
    steps: 37,
    hash: '8de1c3c6',
    answers: ['[1, 2, 5, 6]', 'Cắt dở: gọi xuống hai con', 'Ngoài đoạn: trả về 0', '2'],
  },
  'lca': {
    steps: 41,
    hash: 'aad18052',
    answers: ['2', 'Không nhảy vì `up[u][k] == up[v][k]`', 'Nhảy cả hai: u = 4, v = 5', '2'],
  },
  'heavy-light-decomposition': {
    steps: 38,
    hash: 'fddcef4a',
    answers: ['7', '4', '8/4', '6', '[7, 8]'],
  },
  'trie': {
    steps: 46,
    hash: 'da3cd02f',
    answers: [
      'Đi xuống nút có sẵn 1, cnt[1] = 2',
      '2',
      "Không có cạnh 'u': trả về 0",
      'Nhánh 1, res = 4',
      'Nhánh 0, res = 4',
    ],
  },
};

/** Băm FNV-1a 32 bit của một chuỗi, viết dạng 8 chữ số hex. */
function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Bộ sinh số giả ngẫu nhiên có seed (mulberry32). */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Số nguyên ngẫu nhiên trong [lo, hi]. */
const intIn = (rand: () => number, lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1));

const vizs = new Map<string, AlgorithmVisualization>();
beforeAll(async () => {
  for (const id of IDS) {
    const v = await loadVisualization(id);
    if (v) vizs.set(id, v);
  }
});
const viz = (id: Id): AlgorithmVisualization => vizs.get(id) as AlgorithmVisualization;
const spec = (id: Id): VizInputSpec => viz(id).input as VizInputSpec;

/** Kiểm chuỗi nhập (các ô không nêu lấy theo mẫu); trả về lỗi theo id ô. */
function errorsOf(id: Id, raw: Record<string, string>): Record<string, string> {
  return validateInput(spec(id), { ...defaultRaw(spec(id)), ...raw }).errors;
}

/** Chạy mô phỏng với chuỗi nhập hợp lệ (các ô không nêu lấy theo mẫu). */
function run(id: Id, raw: Record<string, string>): { steps: TraceStep[]; values: VizInputValues } {
  const r = validateInput(spec(id), { ...defaultRaw(spec(id)), ...raw });
  expect(r.errors, JSON.stringify(raw)).toEqual({});
  const values = r.values as VizInputValues;
  return { steps: viz(id).buildTrace(values), values };
}

/** Lỗi bất biến của một trace sinh từ dữ liệu riêng; rỗng khi ổn. */
function traceIssues(steps: readonly TraceStep[]): string[] {
  const issues: string[] = [];
  if (steps.length === 0) issues.push('trace rỗng');
  if (steps.length > VIZ_LIMITS.inputStepsMax) issues.push(`${steps.length} bước`);
  if (steps[0]?.predict) issues.push('bước đầu có câu hỏi');
  steps.forEach((s, k) => {
    const len = [...s.description].length;
    if (len > VIZ_LIMITS.stepDescMax) issues.push(`b${k}: mô tả dài ${len} ký tự`);
    for (const r of s.board?.rows ?? []) {
      if (r.cells.length > VIZ_LIMITS.boardColsMax) issues.push(`b${k}: ${r.cells.length} cột`);
    }
    if ((s.board?.rows.length ?? 0) > VIZ_LIMITS.boardRowsMax) issues.push(`b${k}: quá nhiều hàng`);
    for (const st of s.structures) {
      if (st.items.length > VIZ_LIMITS.structItemsMax) issues.push(`b${k}: cấu trúc quá dài`);
    }
    if (/undefined|NaN|Infinity/.test(s.description)) issues.push(`b${k}: mô tả hỏng "${s.description}"`);
    const p = s.predict;
    if (!p) return;
    if (p.choices.length < 2 || p.choices.length > 4) issues.push(`b${k}: ${p.choices.length} lựa chọn`);
    // Các lựa chọn khác nhau từng đôi, kể cả khi chỉ khác khoảng trắng hay hoa thường.
    const norm = p.choices.map((c) => c.trim().replace(/\s+/g, ' ').toLowerCase());
    if (new Set(norm).size !== p.choices.length) issues.push(`b${k}: lựa chọn trùng ${JSON.stringify(p.choices)}`);
    if (!Number.isInteger(p.answer) || p.answer < 0 || p.answer >= p.choices.length) {
      issues.push(`b${k}: answer ${p.answer} không hợp lệ`);
    }
    if (k > 0 && steps[k - 1].predict) issues.push(`b${k}: hai câu hỏi liền nhau`);
  });
  return issues;
}

/** Mọi chữ hiển thị trạng thái của một bước, để dò con số của đáp án. */
function stateText(step: TraceStep): string {
  const parts: string[] = [step.description, step.board?.caption ?? ''];
  parts.push(...Object.values(step.variables ?? {}), ...Object.values(step.badges ?? {}));
  for (const st of step.structures) {
    for (const item of st.items) parts.push(item.label, item.value ?? '');
  }
  for (const row of step.board?.rows ?? []) {
    for (const cell of row.cells) parts.push(cell.value);
  }
  return parts.join(' \n ');
}

/**
 * Câu "đoán bước kế" có đáp án là một con số thì con số đó phải hiện ra ở bước
 * mang câu hỏi (bước hiện ra sau khi trả lời); rỗng khi ổn.
 */
function predictAnswerIssues(steps: readonly TraceStep[]): string[] {
  const issues: string[] = [];
  steps.forEach((s, k) => {
    const answer = s.predict?.choices[s.predict.answer]?.trim() ?? '';
    if (!/^-?\d+$/.test(answer)) return;
    const shown = new Set<number>();
    for (const m of stateText(s).matchAll(/(-?)(\d+)/g)) {
      shown.add(Number(m[2]));
      if (m[1] === '-') shown.add(-Number(m[2]));
    }
    if (!shown.has(Number(answer))) issues.push(`b${k}: đáp án ${answer} không hiện trong bước`);
  });
  return issues;
}

/** Kiểm chung cho một lượt chạy dữ liệu riêng: trace, câu hỏi, cảnh và code. */
function commonChecks(id: Id, steps: TraceStep[], values: VizInputValues, note: string): void {
  expect(traceIssues(steps), note).toEqual([]);
  expect(predictAnswerIssues(steps), note).toEqual([]);
  const v = viz(id);
  if (v.graphFor) {
    const g = v.graphFor(values);
    const nodeIds = new Set(g.nodes.map((x) => x.id));
    const edgeIds = new Set(g.edges.map((e) => e.id));
    expect(edgeIds.size, note).toBe(g.edges.length);
    for (const s of steps) {
      for (const k of [...Object.keys(s.nodes), ...Object.keys(s.badges ?? {})]) {
        expect(nodeIds.has(k), `${note}: đỉnh ${k}`).toBe(true);
      }
      for (const k of Object.keys(s.edges)) expect(edgeIds.has(k), `${note}: cạnh ${k}`).toBe(true);
    }
    const q = layoutQuality(g.nodes, g.edges);
    expect(q.minNodeDist, note).toBeGreaterThanOrEqual(LAYOUT.nodeGap);
    expect(q.edgeThroughNode, note).toBe(0);
  }
  if (v.codeFor) {
    expect(v.codeFor(values).split('\n').length, note).toBe(v.code.split('\n').length);
  }
}

const last = (steps: readonly TraceStep[]): TraceStep => steps[steps.length - 1];

describe('trace mẫu giữ nguyên', () => {
  for (const id of IDS) {
    it(`${id}: không truyền input thì trace như trước; nhập lại dữ liệu mẫu cũng vậy`, () => {
      const steps = viz(id).buildTrace();
      const answers = steps.flatMap((s) => (s.predict ? [s.predict.choices[s.predict.answer]] : []));
      const want = SAMPLE_TRACE[id];
      expect({ steps: steps.length, answers }).toEqual({ steps: want.steps, answers: want.answers });
      expect(fnv1a(JSON.stringify(steps))).toBe(want.hash);
      expect(viz(id).buildTrace(defaultValues(spec(id)))).toEqual(steps);
      // Dữ liệu mẫu qua ô nhập thì cảnh và code cũng giữ nguyên.
      const v = viz(id);
      if (v.graphFor) expect(v.graphFor(defaultValues(spec(id)))).toEqual(v.graph);
      if (v.codeFor) expect(v.codeFor(defaultValues(spec(id)))).toBe(v.code);
    });
  }
});

describe('fenwick-tree', () => {
  it('chặn chỉ số vượt n, l > r và delta = 0 kèm lý do', () => {
    const e = errorsOf('fenwick-tree', { a: '1 2 3 4', q: '5', pos: '6', l: '3', r: '2', delta: '0' });
    expect(e.q).toBe('query(q) cần q ≤ n: mảng a em nhập có n = 4 phần tử nên không có a[5].');
    expect(e.pos).toContain('update(i, delta) cần i ≤ n');
    expect(e.l).toContain('l phải ≤ r');
    expect(e.delta).toContain('delta = 0');
    expect(errorsOf('fenwick-tree', { r: '7', a: '1 2 3' }).r).toContain('rangeSum(l, r) cần r ≤ n');
    expect(errorsOf('fenwick-tree', { a: '1' }).a).toMatch(/Cần từ 2 đến 12 số/);
    expect(errorsOf('fenwick-tree', { a: '1 2 x' }).a).toMatch(/không phải số nguyên/);
    expect(errorsOf('fenwick-tree', { a: '1 2 99' }).a).toMatch(/ngoài khoảng cho phép từ -9 đến 20/);
    expect(errorsOf('fenwick-tree', { a: '' }).a).toMatch(/đang trống/);
    expect(errorsOf('fenwick-tree', { q: '0' }).q).toMatch(/ngoài khoảng/);
  });

  it('query, update và rangeSum khớp tổng cộng dồn tính trực tiếp, kể cả l = 1', () => {
    const rand = rng(0xf3e);
    for (let k = 0; k < RUNS; k++) {
      const n = k % 4 === 0 ? 2 : intIn(rand, 2, 12);
      const a = Array.from({ length: n }, () => intIn(rand, -9, 20));
      const q = intIn(rand, 1, n);
      const pos = intIn(rand, 1, n);
      const delta = (intIn(rand, 0, 1) ? 1 : -1) * intIn(rand, 1, 9);
      const l = k % 5 === 0 ? 1 : intIn(rand, 1, n);
      const r = intIn(rand, l, n);
      const raw = { a: a.join(' '), q: String(q), pos: String(pos), delta: String(delta), l: String(l), r: String(r) };
      const note = JSON.stringify(raw);
      const { steps, values } = run('fenwick-tree', raw);
      commonChecks('fenwick-tree', steps, values, note);
      // Bản tính độc lập: cộng thẳng trên mảng.
      const before = a.slice(0, q).reduce((s, x) => s + x, 0);
      const after = a.map((x, i) => (i + 1 === pos ? x + delta : x));
      const range = after.slice(l - 1, r).reduce((s, x) => s + x, 0);
      expect(last(steps).description, note).toContain(
        `query(${q}) = ${before}; sau update(${pos}, ${delta}) thì rangeSum(${l}, ${r}) = ${range}.`,
      );
      // Hàng bit cuối cùng đúng định nghĩa bit[i] = tổng a trên (i - lowbit(i), i].
      const bitRow = steps[steps.length - 2].board?.rows[1].cells.map((c) => Number(c.value)) ?? [];
      const want = after.map((_, i) => {
        const j = i + 1;
        return after.slice(j - (j & -j), j).reduce((s, x) => s + x, 0);
      });
      expect(bitRow, note).toEqual(want);
      expect(viz('fenwick-tree').codeFor?.(values).split('\n').slice(-2).join('\n')).toBe(
        `// main: n = ${n}; build(a);\n//       query(${q}); update(${pos}, ${delta}); rangeSum(${l}, ${r});`,
      );
    }
  });
});

/** Đoạn [l, r] của mọi nút segment tree trên [lo, hi], tính độc lập theo cách chia đôi. */
function segNodes(lo: number, hi: number): Map<number, [number, number]> {
  const out = new Map<number, [number, number]>();
  const go = (id: number, l: number, r: number) => {
    out.set(id, [l, r]);
    if (l === r) return;
    const m = Math.floor((l + r) / 2);
    go(2 * id, l, m);
    go(2 * id + 1, m + 1, r);
  };
  go(1, lo, hi);
  return out;
}
const sumOf = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0);

describe('segment-tree', () => {
  it('chặn chỉ số ngoài mảng, u > v và phép gán không đổi gì', () => {
    const e = errorsOf('segment-tree', { a: '4 5 6', v: '3', pos: '5', u: '2' });
    expect(e.v).toBe('Cuối đoạn v = 3 không có trong mảng: a em nhập có n = 3 phần tử, đánh số từ 0 đến 2.');
    expect(e.pos).toContain('Vị trí pos = 5 không có trong mảng');
    expect(errorsOf('segment-tree', { u: '5', v: '3' }).u).toContain('u phải ≤ v');
    expect(errorsOf('segment-tree', { a: '1 2 3', pos: '1', val: '2' }).val).toContain('a[1] đang bằng 2 rồi');
    expect(errorsOf('segment-tree', { a: '1 2 3 4 5 6 7 8 9' }).a).toMatch(/từ 2 đến 8 số.*cây 8 lá/);
    expect(errorsOf('segment-tree', { u: '-1' }).u).toMatch(/ngoài khoảng cho phép từ 0 đến 7/);
  });

  it('tổng đoạn trước và sau khi gán khớp cộng trực tiếp; cây vẽ đủ nút và không chồng', () => {
    const rand = rng(0x5e9);
    for (let k = 0; k < RUNS; k++) {
      const n = k % 7 === 0 ? 2 : intIn(rand, 2, 8);
      const a = Array.from({ length: n }, () => intIn(rand, -9, 20));
      const u = intIn(rand, 0, n - 1);
      const v = intIn(rand, u, n - 1);
      const pos = intIn(rand, 0, n - 1);
      let val = intIn(rand, -9, 20);
      if (val === a[pos]) val = a[pos] === 20 ? 19 : a[pos] + 1;
      const raw = { a: a.join(' '), u: String(u), v: String(v), pos: String(pos), val: String(val) };
      const note = JSON.stringify(raw);
      const { steps, values } = run('segment-tree', raw);
      commonChecks('segment-tree', steps, values, note);
      const before = sumOf(a.slice(u, v + 1));
      const after = a.map((x, i) => (i === pos ? val : x));
      const ans2 = sumOf(after.slice(u, v + 1));
      expect(last(steps).description, note).toBe(
        `Tổng a[${u}..${v}] ban đầu là ${before}, sau khi gán a[${pos}] = ${val} thì bằng ${ans2}. ` +
          `Truy vấn ghép từ ${last(steps).description.match(/ghép từ (\d+) nút/)?.[1]} nút nằm trọn trong đoạn, ` +
          'cập nhật đi một đường từ gốc tới lá, nên cả hai đều O(log n).',
      );
      // Badge t= của mọi nút ở bước cuối đúng bằng tổng đoạn của nút trên mảng mới.
      const nodes = segNodes(0, n - 1);
      expect(viz('segment-tree').graphFor?.(values).nodes.length, note).toBe(nodes.size);
      for (const [id, [l, r]] of nodes) {
        expect(last(steps).badges?.[String(id)], `${note} nút ${id}`).toBe(`t=${sumOf(after.slice(l, r + 1))}`);
      }
      // Số nút nằm trọn được lấy: phân rã chuẩn của đoạn [u, v].
      const canon = [...nodes].filter(([id, [l, r]]) => {
        if (l < u || r > v) return false;
        const p = nodes.get(id >> 1);
        return id === 1 || !p || p[0] < u || p[1] > v;
      });
      expect(last(steps).description, note).toContain(`ghép từ ${canon.length} nút`);
    }
  });
});

describe('segment-tree-lazy', () => {
  it('chặn đoạn ngoài mảng, u > v, giá trị nhiều chữ số và x không dương', () => {
    const e = errorsOf('segment-tree-lazy', { a: '1 2 3 4', v1: '5', u2: '3', v2: '1' });
    expect(e.v1).toBe('Đoạn cộng kết thúc ở v = 5 nhưng a em nhập chỉ có n = 4 phần tử, đánh số từ 0 đến 3.');
    expect(e.u2).toContain('u phải ≤ v');
    expect(errorsOf('segment-tree-lazy', { a: '1 2 3', u2: '0', v2: '6' }).v2).toContain('Đoạn truy vấn kết thúc ở v = 6');
    expect(errorsOf('segment-tree-lazy', { a: '1 12 3' }).a).toMatch(/từ 0 đến 9.*một chữ số/);
    expect(errorsOf('segment-tree-lazy', { x: '0' }).x).toMatch(/từ 1 đến 9.*số dương/);
    expect(errorsOf('segment-tree-lazy', { a: '1 2 3 4 5 6 7 8 9' }).a).toMatch(/từ 2 đến 8 số/);
  });

  it('tổng đoạn sau khi cộng lười khớp cộng trực tiếp; st mọi nút đúng bất biến lazy', () => {
    const rand = rng(0x1a2);
    for (let k = 0; k < RUNS; k++) {
      const n = k % 6 === 0 ? 2 : intIn(rand, 2, 8);
      const a = Array.from({ length: n }, () => intIn(rand, 0, 9));
      const u1 = intIn(rand, 0, n - 1);
      const v1 = k % 5 === 0 ? n - 1 : intIn(rand, u1, n - 1);
      const x = intIn(rand, 1, 9);
      const u2 = intIn(rand, 0, n - 1);
      const v2 = intIn(rand, u2, n - 1);
      const raw = { a: a.join(' '), u1: String(u1), v1: String(v1), x: String(x), u2: String(u2), v2: String(v2) };
      const note = JSON.stringify(raw);
      const { steps, values } = run('segment-tree-lazy', raw);
      commonChecks('segment-tree-lazy', steps, values, note);
      const real = a.map((y, i) => (u1 <= i && i <= v1 ? y + x : y));
      const ans = sumOf(real.slice(u2, v2 + 1));
      // Đoạn một phần tử ghi a[i] thay cho phép cộng một số hạng (tránh "= 12 = 12").
      const terms = u2 === v2 ? `a[${u2}]` : real.slice(u2, v2 + 1).join(' + ');
      expect(last(steps).description, note).toContain(`tổng a[${u2}..${v2}] = ${terms} = ${ans}.`);
      // Bất biến của lazy: st[id] luôn bằng tổng thật của đoạn trừ phần nhãn ở tổ tiên chưa đẩy.
      const nodes = segNodes(0, n - 1);
      const badges = last(steps).badges ?? {};
      const lzOf = (id: number) => Number(badges[String(id)]?.match(/\+(\d+)/)?.[1] ?? 0);
      for (const [id, [l, r]] of nodes) {
        let pending = 0;
        for (let p = id >> 1; p >= 1; p >>= 1) pending += lzOf(p);
        const st = Number(badges[String(id)]?.match(/^s=(-?\d+)/)?.[1]);
        expect(st, `${note} nút ${id}`).toBe(sumOf(real.slice(l, r + 1)) - pending * (r - l + 1));
      }
    }
  });
});

/**
 * Mảng cha p[1..n] ngẫu nhiên của một cây: gốc ngẫu nhiên, mỗi đỉnh mới nhận cha
 * là một đỉnh đã có; bỏ cây sâu hơn `maxDepth`.
 */
function randomParents(rand: () => number, n: number, maxDepth = Infinity): number[] {
  for (;;) {
    const order = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const p = Array<number>(n + 1).fill(0);
    const depth = Array<number>(n + 1).fill(0);
    // Khoảng 30% số lượt dựng cây dạng đường dài (cha thường là đỉnh vừa thêm) để có
    // cây sâu.
    const chain = rand() < 0.3;
    for (let i = 1; i < n; i++) {
      const par = chain && rand() < 0.8 ? order[i - 1] : order[intIn(rand, 0, i - 1)];
      p[order[i]] = par;
      depth[order[i]] = depth[par] + 1;
    }
    if (Math.max(...depth) <= maxDepth) return p.slice(1);
  }
}

/** LCA tính độc lập: đi lên từ u ghi mọi tổ tiên, rồi đi lên từ v tới khi gặp. */
function naiveLca(p: readonly number[], u: number, v: number): number {
  const anc = new Set<number>();
  for (let c = u; c !== 0; c = p[c - 1]) anc.add(c);
  let c = v;
  while (!anc.has(c)) c = p[c - 1];
  return c;
}

describe('cây nhập bằng mảng cha (lca, heavy-light-decomposition)', () => {
  for (const id of ['lca', 'heavy-light-decomposition'] as const) {
    it(`${id}: chặn cha không tồn tại, tự làm cha, thiếu gốc, nhiều gốc, chu trình`, () => {
      const e = (p: string) => errorsOf(id, { p })['p'];
      expect(e('0 1 7')).toBe(
        'p[3] = 7 nhưng cây chỉ có n = 3 đỉnh (n là số phần tử em nhập, các đỉnh đánh số từ 1 đến 3), ' +
          'nên không có đỉnh 7 để làm cha.',
      );
      expect(e('0 2 1')).toBe('p[2] = 2: đỉnh 2 không thể là cha của chính nó.');
      expect(e('2 3 1')).toMatch(/^Chưa có gốc: cây cần đúng một đỉnh không có cha/);
      expect(e('0 1 0 3')).toBe(
        'Có 2 đỉnh ghi 0 (đỉnh 1, 3) nên có 2 gốc, tức là nhiều cây rời nhau, không liên thông. ' +
          'Cây chỉ có một gốc: giữ 0 ở một đỉnh, các đỉnh kia ghi cha của chúng.',
      );
      expect(e('0 1 4 5 4 3')).toBe(
        'Mảng cha có chu trình 4 → 5 → 4: đi theo cha từ 4 quay lại chính nó, không bao giờ tới gốc 1. ' +
          'Vì vậy các đỉnh 3, 4, 5, 6 bị tách khỏi gốc (không liên thông), đây không phải một cây.',
      );
      expect(e('0')).toMatch(/Cần từ 2 đến/);
      expect(e('0 -1')).toMatch(/ngoài khoảng cho phép từ 0 đến/);
      expect(e('0 1 a')).toMatch(/không phải số nguyên/);
      expect(e('')).toMatch(/đang trống/);
      // Gốc không nhất thiết là đỉnh 1.
      expect(e('2 0 2')).toBeUndefined();
    });
  }

  it('lca: chặn cây sâu quá 7 (LOG = 3) và truy vấn có đỉnh ngoài cây', () => {
    expect(errorsOf('lca', { p: '0 1 2 3 4 5 6 7 8' }).p).toBe(
      'Đỉnh 9 cách gốc 1 tới 8 cạnh, nhưng code khai báo LOG = 3 nên bảng up chỉ nhảy được tối đa ' +
        '1 + 2 + 4 = 7 bước. Hãy nhập cây thấp hơn (mọi đỉnh cách gốc nhiều nhất 7 cạnh).',
    );
    expect(errorsOf('lca', { p: '0 1 2 3 4 5 6 7' }).p).toBeUndefined();
    expect(errorsOf('lca', { p: '0 1 1', queries: '1 2\n3 5' }).queries).toBe(
      'Truy vấn thứ 2 (3 5): đỉnh 5 không có trong cây vì cây chỉ có n = 3 đỉnh (đánh số từ 1 đến 3).',
    );
    expect(errorsOf('lca', { queries: '1 2\n3 4\n5 6' }).queries).toMatch(/từ 1 đến 2 truy vấn/);
  });

  it('lca: kết quả khớp cách đi lên từng bước, kể cả u = v, u là tổ tiên của v, gốc khác 1', () => {
    const rand = rng(0x1ca);
    for (let k = 0; k < RUNS; k++) {
      const n = k % 8 === 0 ? 2 : intIn(rand, 2, 10);
      const p = randomParents(rand, n, 7);
      const qs = Array.from({ length: intIn(rand, 1, 2) }, (_, j) => {
        const u = intIn(rand, 1, n);
        // Ca biên: u = v, và v là cha của u.
        if (k % 9 === 0 && j === 0) return [u, u];
        if (k % 9 === 1 && j === 0 && p[u - 1] !== 0) return [p[u - 1], u];
        return [u, intIn(rand, 1, n)];
      });
      const raw = { p: p.join(' '), queries: qs.map((q) => q.join(' ')).join('\n') };
      const note = JSON.stringify(raw);
      const { steps, values } = run('lca', raw);
      commonChecks('lca', steps, values, note);
      const want = qs.map(([u, v]) => `lca(${u}, ${v}) = ${naiveLca(p, u, v)}`).join('; ');
      expect(last(steps).description, note).toBe(`Kết quả: ${want}.`);
      // Bảng up ở bước cuối: up[v][k] là tổ tiên thứ 2^k (dừng ở gốc).
      const root = p.indexOf(0) + 1;
      const climb = (v: number, s: number) => {
        let c = v;
        for (let t = 0; t < s && c !== root; t++) c = p[c - 1];
        return c;
      };
      for (let kk = 0; kk < 3; kk++) {
        const row = last(steps).structures.find((s) => s.title.startsWith(`up[v][${kk}]`));
        expect(row?.items.map((x) => Number(x.value)), note).toEqual(
          Array.from({ length: n }, (_, i) => climb(i + 1, 1 << kk)),
        );
      }
      expect(viz('lca').codeFor?.(values).split('\n').pop(), note).toBe(
        `// main: dfs(${root}, ${root}); build(n); ${qs.map(([u, v]) => `lca(${u}, ${v});`).join(' ')}`,
      );
      // Lời dẫn "x là tổ tiên của y" luôn đúng chiều (lời dẫn cũ ghi ngược khi đổi chỗ u, v).
      for (const s of steps) {
        const m = s.description.match(/tức (\d+) là tổ tiên của (\d+)/);
        if (m) expect(naiveLca(p, Number(m[1]), Number(m[2])), `${note}: ${s.description}`).toBe(Number(m[1]));
      }
    }
  });
});

/**
 * HLD tính độc lập: sz, con nặng (sz lớn nhất, hòa thì con số nhỏ hơn vì con
 * được duyệt tăng dần và so sánh chặt), rồi head/pos theo DFS đi con nặng trước.
 */
function naiveHld(p: readonly number[]): { head: number[]; pos: number[] } {
  const n = p.length;
  const kids: number[][] = Array.from({ length: n + 1 }, () => []);
  for (let v = 1; v <= n; v++) if (p[v - 1] !== 0) kids[p[v - 1]].push(v);
  const root = p.indexOf(0) + 1;
  const sz = Array<number>(n + 1).fill(1);
  const order: number[] = [];
  const stack = [root];
  while (stack.length) {
    const u = stack.pop() as number;
    order.push(u);
    stack.push(...kids[u]);
  }
  for (const u of order.reverse()) for (const c of kids[u]) sz[u] += sz[c];
  const heavy = kids.map((ks) => ks.reduce((b, c) => (b === 0 || sz[c] > sz[b] ? c : b), 0));
  const head = Array<number>(n + 1).fill(0);
  const pos = Array<number>(n + 1).fill(0);
  let cur = 0;
  const go = (u: number, h: number) => {
    head[u] = h;
    pos[u] = cur++;
    if (heavy[u]) go(heavy[u], h);
    for (const c of kids[u]) if (c !== heavy[u]) go(c, c);
  };
  go(root, root);
  return { head, pos };
}

describe('heavy-light-decomposition', () => {
  it('chặn đầu đường ngoài cây', () => {
    const e = errorsOf('heavy-light-decomposition', { p: '0 1 1 2', u: '5', v: '9' });
    expect(e.u).toBe('Đỉnh u = 5 không có trong cây: cây em nhập có n = 4 đỉnh, đánh số từ 1 đến 4.');
    expect(e.v).toContain('Đỉnh v = 9 không có trong cây');
    expect(errorsOf('heavy-light-decomposition', { u: '13' }).u).toMatch(/ngoài khoảng cho phép từ 1 đến 12/);
  });

  it('head/pos khớp bản tính độc lập; các đoạn phủ đúng các đỉnh trên đường u–v', () => {
    const rand = rng(0x41d);
    for (let k = 0; k < RUNS; k++) {
      const n = k % 8 === 0 ? 2 : intIn(rand, 2, 12);
      const p = randomParents(rand, n);
      const u = intIn(rand, 1, n);
      const v = k % 9 === 0 ? u : intIn(rand, 1, n);
      const raw = { p: p.join(' '), u: String(u), v: String(v) };
      const note = JSON.stringify(raw);
      const { steps, values } = run('heavy-light-decomposition', raw);
      commonChecks('heavy-light-decomposition', steps, values, note);
      const { head, pos } = naiveHld(p);
      for (let x = 1; x <= n; x++) {
        expect(last(steps).badges?.[String(x)], `${note} đỉnh ${x}`).toBe(`${head[x]}/${pos[x]}`);
      }
      // Đỉnh trên đường u–v: từ u và v đi lên tới LCA.
      const w = naiveLca(p, u, v);
      const path = new Set<number>([w]);
      for (const s of [u, v]) for (let c = s; c !== w; c = p[c - 1]) path.add(c);
      const sorted = [...path].sort((x, y) => x - y);
      expect(last(steps).description, note).toContain(
        `phủ đúng ${sorted.length} đỉnh ${sorted.join(', ')} của đường ${u}–${v}.`,
      );
      // Các ô đã lấy trên mảng pos đúng bằng pos của các đỉnh trên đường.
      const cells = last(steps).board?.rows[0].cells ?? [];
      const taken = cells.flatMap((c, i) => (c.state === 'selected' ? [i] : [])).sort((x, y) => x - y);
      expect(taken, note).toEqual(sorted.map((x) => pos[x]).sort((x, y) => x - y));
      expect(steps.find((s) => s.description.includes('là LCA của'))?.description, note).toContain(
        `Đỉnh ${w} là LCA của ${u} và ${v}.`,
      );
    }
  });
});

describe('trie', () => {
  it('chặn chữ hoa hoặc có dấu, từ quá dài, quá nhiều từ, số ngoài 3 bit', () => {
    expect(errorsOf('trie', { words: 'to Tea' }).words).toMatch(/"Tea".*chữ cái thường.*ch - 'a'/);
    expect(errorsOf('trie', { words: 'cây' }).words).toMatch(/chữ cái thường/);
    expect(errorsOf('trie', { words: 'ab abcd' }).words).toBe(
      'Từ thứ 2 ("abcd") có 4 ký tự; mỗi từ cần từ 1 đến 3 ký tự. Vì mỗi ký tự là một tầng của cây, ' +
        'quá 3 tầng thì nhãn c=… đè lên nút ở màn điện thoại.',
    );
    expect(errorsOf('trie', { words: 'abc bcd cde def' }).words).toBeUndefined();
    expect(errorsOf('trie', { prefixes: 'abcd' }).prefixes).toMatch(/có 4 ký tự; mỗi tiền tố cần từ 1 đến 3/);
    expect(errorsOf('trie', { words: 'a b c d e' }).words).toMatch(/từ 1 đến 4 từ/);
    expect(errorsOf('trie', { prefixes: 'a b c' }).prefixes).toMatch(/từ 1 đến 2 tiền tố/);
    expect(errorsOf('trie', { nums: '1 8' }).nums).toMatch(/ngoài khoảng cho phép từ 0 đến 7.*B = 3 bit/);
    expect(errorsOf('trie', { nums: '5' }).nums).toMatch(/từ 2 đến 4 số/);
    expect(errorsOf('trie', { words: '' }).words).toMatch(/đang trống/);
  });

  it('đếm tiền tố và cặp XOR lớn nhất khớp vét cạn; cnt mỗi nút là số từ đi qua', () => {
    const rand = rng(0x7e1);
    const letters = 'abcz';
    for (let k = 0; k < RUNS; k++) {
      // Bảng chữ hẹp để các từ hay chung tiền tố; có lượt từ trùng nhau.
      const word = () => Array.from({ length: intIn(rand, 1, 3) }, () => letters[intIn(rand, 0, k % 3 === 0 ? 1 : 3)]).join('');
      const words = Array.from({ length: intIn(rand, 1, 4) }, word);
      if (k % 10 === 0) words.push(words[0]);
      const ws = words.slice(0, 4);
      const prefixes = Array.from({ length: intIn(rand, 1, 2) }, word);
      const nums = Array.from({ length: intIn(rand, 2, 4) }, () => intIn(rand, 0, 7));
      const raw = { words: ws.join(' '), prefixes: prefixes.join(' '), nums: nums.join(' ') };
      const note = JSON.stringify(raw);
      const { steps, values } = run('trie', raw);
      commonChecks('trie', steps, values, note);
      let best = -1;
      for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) best = Math.max(best, nums[i] ^ nums[j]);
      const counts = prefixes.map((p) => `${ws.filter((w) => w.startsWith(p)).length} từ có tiền tố "${p}"`);
      const end = last(steps).description;
      expect(end, note).toContain(`Kết quả: ${counts.join(', ')}. Với {${nums.join(', ')}}, `);
      expect(end, note).toMatch(new RegExp(`lớn nhất là \\d XOR \\d = ${best}\\. `));
      // Mỗi tiền tố của các từ có một nút, cnt = số từ đi qua (tính cả từ trùng); nút
      // có từ kết thúc thêm dấu ✓ (nhãn ngắn để vừa màn 360px).
      for (let i = 0; i < ws.length; i++) {
        for (let len = 1; len <= ws[i].length; len++) {
          const pre = ws[i].slice(0, len);
          const c = ws.filter((w) => w.startsWith(pre)).length;
          const mark = ws.includes(pre) ? '✓' : '';
          expect(last(steps).badges?.[`w:${pre}`], `${note} "${pre}"`).toBe(`c=${c}${mark}`);
        }
      }
    }
  });
});

describe('merge-sort-tree', () => {
  it('chặn l > r, r vượt n, k ngoài 0..9, quá hai truy vấn và bộ thiếu số', () => {
    const e = (raw: Record<string, string>) => errorsOf('merge-sort-tree', raw).queries;
    expect(e({ queries: '3 2 1' })).toBe(
      'Truy vấn đầu tiên (3 2 1): l phải ≤ r để đoạn a[l..r] có ít nhất một phần tử; đang có l = 3 > r = 2.',
    );
    expect(e({ a: '1 2 3', queries: '1 2 1\n2 5 4' })).toBe(
      'Truy vấn thứ 2 (2 5 4): r = 5 vượt n = 3, mảng a em nhập không có a[5].',
    );
    expect(e({ queries: '1 2 12' })).toMatch(/k.*từ 0 đến 9/);
    expect(e({ queries: '1 2 3\n1 2 3\n1 2 3' })).toMatch(/từ 1 đến 2 truy vấn.*hai lời gọi query/);
    expect(e({ queries: '1 2' })).toMatch(/thiếu|chưa đủ|3 số/);
    expect(errorsOf('merge-sort-tree', { a: '1 22 3' }).a).toMatch(/từ 0 đến 9/);
  });

  it('số phần tử ≤ k trong a[l..r] khớp đếm trực tiếp; badge mỗi nút là dãy đã sắp của đoạn', () => {
    const rand = rng(0x3e5);
    for (let k = 0; k < RUNS; k++) {
      const n = k % 6 === 0 ? 2 : intIn(rand, 2, 8);
      const a = Array.from({ length: n }, () => intIn(rand, 0, 9));
      const qs = Array.from({ length: intIn(rand, 1, 2) }, () => {
        const l = intIn(rand, 1, n);
        return [l, intIn(rand, l, n), intIn(rand, 0, 9)];
      });
      const raw = { a: a.join(' '), queries: qs.map((q) => q.join(' ')).join('\n') };
      const note = JSON.stringify(raw);
      const { steps, values } = run('merge-sort-tree', raw);
      commonChecks('merge-sort-tree', steps, values, note);
      const ends = steps.filter((s) => s.description.startsWith('Đáp án '));
      expect(ends.length, note).toBe(qs.length);
      qs.forEach(([l, r, kk], i) => {
        const want = a.slice(l - 1, r).filter((x) => x <= kk).length;
        expect(ends[i].description, note).toMatch(new RegExp(`^Đáp án ${want}, `));
      });
      for (const [id, [lo, hi]] of segNodes(1, n)) {
        const sorted = a.slice(lo - 1, hi).sort((x, y) => x - y).join(' ');
        expect(last(steps).badges?.[String(id)], `${note} nút ${id}`).toBe(sorted);
      }
      const code = viz('merge-sort-tree').codeFor?.(values).split('\n') ?? [];
      expect(code.slice(-4), note).toEqual([
        `// main: a[1..${n}] = {${a.join(', ')}};`,
        `// build(1, 1, ${n});`,
        `// query(1, 1, ${n}, ${qs[0].join(', ')});`,
        qs[1] ? `// query(1, 1, ${n}, ${qs[1].join(', ')});` : '',
      ]);
    }
  });
});

describe('lời dẫn ở ca biên', () => {
  const texts = (steps: readonly TraceStep[]) => steps.map((s) => s.description);

  it('segment-tree-lazy: đoạn hỏi một phần tử không lặp vế "= 14 = 14"', () => {
    // a sau khi cộng 5 vào a[1..3] = [4, 5, 14, 7, 7].
    const { steps } = run('segment-tree-lazy', { a: '4 0 9 2 7', u1: '1', v1: '3', x: '5', u2: '2', v2: '2' });
    expect(last(steps).description).toMatch(/^Kết quả: tổng a\[2\.\.2\] = a\[2\] = 14\. /);
  });

  it('merge-sort-tree: truy vấn hai dùng lại nút lớn như truy vấn một thì không ghi "Lần này"', () => {
    const second = (raw: Record<string, string>) =>
      texts(run('merge-sort-tree', raw).steps).find((d) => d.startsWith('Truy vấn thứ hai'));
    expect(second({ a: '5 5', queries: '1 2 0\n1 2 9' })).toBe(
      'Truy vấn thứ hai: a[1..2] có bao nhiêu phần tử ≤ 9? ' +
        'Vẫn có nút giữ tới 2 phần tử mà chỉ cần một lần tìm kiếm nhị phân.',
    );
    // Nút lớn hơn truy vấn trước thì vẫn là "Lần này".
    expect(second({ a: '1 2 3 4', queries: '2 3 1\n1 4 2' })).toContain('Lần này có một nút giữ tới 4 phần tử');
  });

  it('heavy-light-decomposition: hai đầu về cùng một đỉnh thì ghi u = v, không ghi head[1] = head[1]', () => {
    // Hình sao gốc 1: đường 5–8 nhảy từ cả hai lá lên gốc.
    const ds = texts(run('heavy-light-decomposition', { p: '0 1 1 1 1 1 1 1', u: '5', v: '8' }).steps);
    expect(ds).toContain('u = v = 1: hai đầu đã là cùng một đỉnh nên hiển nhiên head[u] = head[v], thoát vòng lặp.');
    expect(ds.join('\n')).not.toMatch(/head\[(\d+)\] = head\[\1\]/);
  });

  it('lca: dòng gợi ý của mảng cha nêu giới hạn độ sâu 7', () => {
    expect(spec('lca').fields[0].hint).toContain('Mọi đỉnh cách gốc nhiều nhất 7 cạnh, vì code khai báo LOG = 3.');
  });
});
