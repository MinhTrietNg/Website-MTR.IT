/**
 * Kho đề, bài "Số ước của tích trên cây con" (subtask 5): đi từng chuỗi nặng từ lá lên,
 * giữ nguyên dữ liệu của con nặng, chỉ thêm lại các cây con nhẹ.
 *
 * Bước nhảy so với subtask 4 (cây đường thẳng): một đỉnh có nhiều con nên phải
 * chọn giữ dữ liệu của đúng một con, con có cây con lớn nhất. Đánh số lại đỉnh để
 * mỗi cây con là một đoạn vị trí liên tiếp, thêm cả cây con nhẹ bằng một vòng for.
 */
import type {
  AlgorithmVisualization,
  BoardCell,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `void addValue(int x) {                       // nhân thêm x vào tích đang giữ
    while (x > 1) {
        int p = spf[x], k = 0;
        while (x % p == 0) { x /= p; k++; }
        cur = cur * inv[cnt[p] + 1] % MOD;   // chia cho thừa số cũ
        cnt[p] += k;
        cur = cur * (cnt[p] + 1) % MOD;      // nhân thừa số mới
    }
}

// tin[v]: vị trí của v; cây con gốc v là các vị trí tin[v] .. tin[v] + sz[v] - 1
for (int i = 0; i < n; i++) {
    int top = order[i];
    if (top != 1 && heavy[par[top]] == top) continue;  // không phải đỉnh đầu chuỗi
    chain.clear();
    for (int v = top; v != 0; v = heavy[v]) chain.push_back(v);
    for (int j = (int)chain.size() - 1; j >= 0; j--) { // từ lá của chuỗi ngược lên
        int v = chain[j];
        addValue(a[v]);
        for (int w : adj[v])
            if (w != par[v] && w != heavy[v])          // cây con nhẹ: thêm từng đỉnh
                for (int t = tin[w]; t < tin[w] + sz[w]; t++) addValue(a[ver[t]]);
        ans[v] = (int)cur;
    }
    for (int t = tin[top]; t < tin[top] + sz[top]; t++) clearValue(a[ver[t]]);
    cur = 1;                                           // dọn trước chuỗi sau
}`;

/**
 * Cây 7 đỉnh, gốc 1; các số chỉ có ước nguyên tố 2, 3, 5 cho bảng cnt gọn. Bảy cột
 * để ở 360px cả bảng vừa khung theo chiều ngang.
 */
const SAMPLE_A = [2, 3, 5, 4, 6, 6, 10];
const SAMPLE_EDGES: readonly (readonly [number, number])[] = [
  [1, 2],
  [1, 3],
  [2, 7],
  [3, 4],
  [3, 5],
  [4, 6],
];

/** Phân tích x thành các cặp (số nguyên tố, số mũ), số nguyên tố tăng dần. */
function factor(x: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= x; p++) {
    let k = 0;
    while (x % p === 0) {
      x /= p;
      k++;
    }
    if (k > 0) out.push([p, k]);
  }
  if (x > 1) out.push([x, 1]);
  return out;
}

/**
 * Sinh trace cho cây `N` đỉnh, số trên đỉnh `A` (A[v - 1] là số của đỉnh v) và
 * các cạnh `EDGES` theo đúng thứ tự đọc. Tách tham số để test đối chiếu ans với
 * cách đếm trực tiếp trên từng cây con; trang chỉ dùng dữ liệu mẫu. Số nhỏ nên
 * `cur` tính đúng giá trị, không lấy dư.
 */
export function traceFor(
  N: number,
  A: readonly number[],
  EDGES: readonly (readonly [number, number])[],
): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const LN = {
    intro: L('// tin[v]: vị trí của v'),
    chain: [L('int top = order[i];'), L('chain.clear();'), L('for (int v = top; v != 0')],
    addSelf: [
      L('int v = chain[j];'),
      L('addValue(a[v]);'),
      L('cur = cur * inv[cnt[p] + 1]'),
      L('cnt[p] += k;'),
      L('cur = cur * (cnt[p] + 1)'),
    ],
    addLight: [L('for (int w : adj[v])'), L('if (w != par[v] && w != heavy[v])'), L('for (int t = tin[w]')],
    ans: L('ans[v] = (int)cur;'),
    clear: [L('for (int t = tin[top]'), L('cur = 1;')],
  };

  const a = [0, ...A];
  const adj: number[][] = Array.from({ length: N + 1 }, () => []);
  for (const [u, v] of EDGES) {
    adj[u].push(v);
    adj[v].push(u);
  }
  // Chuẩn bị giống lời giải: BFS, sz, heavy, tin/ver.
  const par = new Array<number>(N + 1).fill(0);
  const order = [1];
  for (let i = 0; i < order.length; i++) {
    const v = order[i];
    for (const w of adj[v]) {
      if (w !== par[v]) {
        par[w] = v;
        order.push(w);
      }
    }
  }
  const sz = new Array<number>(N + 1).fill(1);
  const heavy = new Array<number>(N + 1).fill(0);
  for (let i = N - 1; i >= 1; i--) sz[par[order[i]]] += sz[order[i]];
  for (let i = 1; i < N; i++) {
    const v = order[i];
    const p = par[v];
    if (heavy[p] === 0 || sz[v] > sz[heavy[p]]) heavy[p] = v;
  }
  const tin = new Array<number>(N + 1).fill(0);
  const ver = new Array<number>(N).fill(0);
  for (const v of order) {
    ver[tin[v]] = v;
    let nxt = tin[v] + 1;
    for (const w of adj[v]) {
      if (w !== par[v]) {
        tin[w] = nxt;
        nxt += sz[w];
      }
    }
  }

  const primes = [...new Set(A.flatMap((x) => factor(x).map(([p]) => p)))].sort((u, v) => u - v);
  const cnt = new Map<number, number>();
  let cur = 1;
  let adds = 0;
  const ans = new Array<number | null>(N + 1).fill(null);
  const inSet = new Set<number>();

  const steps: TraceStep[] = [];
  // Nhãn cột là số đỉnh, xếp theo tin, để bảng chỉ có bốn hàng: ở 360x640 cả bốn
  // hàng (kể cả cha và sz mà các bước đầu cần) vừa khung, không phải cuộn trong cảnh.
  const board = (
    chainSet: Set<number>,
    hot: number | null,
    fresh: Set<number>,
    ansHot: number | null,
  ): BoardView => {
    const byPos = (f: (v: number) => BoardCell): BoardCell[] => ver.map(f);
    return {
      rows: [
        { label: 'cha', cells: byPos((v) => ({ value: v === 1 ? '·' : String(par[v]), state: 'default' })) },
        {
          label: 'sz',
          cells: byPos((v) => ({
            value: String(sz[v]),
            state: v === hot ? 'active' : chainSet.has(v) ? 'highlight' : 'default',
          })),
        },
        {
          label: 'a',
          cells: byPos((v) => ({
            value: String(a[v]),
            state: fresh.has(v) ? 'swap' : inSet.has(v) ? 'selected' : 'default',
          })),
        },
        {
          label: 'ans',
          cells: byPos((v): BoardCell => {
            const x = ans[v];
            if (x === null) return { value: '·', state: 'muted' };
            return { value: String(x), state: (v === ansHot ? 'sorted' : 'default') as CellState };
          }),
        },
      ],
      // Không có caption: dòng chú thích lấy mất chỗ của hàng thứ tư ở màn thấp; nghĩa
      // của nhãn cột và các ô sáng nằm trong mô tả bước đầu.
      colLabels: ver.map(String),
    };
  };
  // cnt[p] nằm trong dải biến, không dùng cấu trúc phụ, để dải không bị chia chỗ.
  const push = (line: number | number[], description: string, b: BoardView, v?: number): void => {
    const variables: Record<string, string> = {};
    if (v !== undefined) variables.v = String(v);
    variables.cur = String(cur);
    for (const p of primes) variables[`cnt[${p}]`] = String(cnt.get(p) ?? 0);
    variables['lần thêm'] = String(adds);
    steps.push({ line, description, nodes: {}, edges: {}, structures: [], variables, board: b });
  };
  const ask = (prompt: string, choices: string[], answer: number, explain: string): void => {
    steps[steps.length - 1].predict = { prompt, choices, answer, explain };
  };
  /** addValue thật: đổi các thừa số (cnt[p] + 1) của cur. */
  const addValue = (v: number): void => {
    for (const [p, k] of factor(a[v])) {
      const c = cnt.get(p) ?? 0;
      cur = (cur / (c + 1)) * (c + k + 1);
      cnt.set(p, c + k);
    }
    inSet.add(v);
    adds++;
  };
  const show = (x: number): string => {
    const f = factor(x);
    if (f.length === 0) return '1';
    const s = f.map(([p, k]) => (k === 1 ? String(p) : Array(k).fill(p).join(' × '))).join(' × ');
    return s === String(x) ? s : `${x} = ${s}`;
  };

  push(
    LN.intro,
    'Nhãn cột là đỉnh, xếp theo tin: cây con gốc v là sz[v] cột liền nhau từ cột v. ' +
      'Ô a sáng là số đang giữ; cur là số ước của tích của chúng, lúc đầu là 1.',
    board(new Set(), null, new Set(), null),
  );

  let chainNo = 0;
  for (const top of order) {
    if (top !== 1 && heavy[par[top]] === top) continue;
    chainNo++;
    const chain: number[] = [];
    for (let v = top; v !== 0; v = heavy[v]) chain.push(v);
    const chainSet = new Set(chain);
    push(
      LN.chain,
      `Chuỗi nặng từ đỉnh ${top}: ${chain.join(' → ')}` +
        (chain.length > 1 ? ', mỗi bước đi xuống con có sz lớn nhất.' : ' (một đỉnh).') +
        ' Đi từ cuối chuỗi ngược lên.',
      board(chainSet, null, new Set(), null),
    );
    if (chainNo === 1 && chain.length >= 3) {
      const light = adj[top].filter((w) => w !== par[top] && w !== heavy[top]);
      const lightPath: number[] = [top];
      if (light.length > 0) for (let v = light[0]; v !== 0; v = heavy[v]) lightPath.push(v);
      ask(
        `Chuỗi nặng bắt đầu ở đỉnh ${top} gồm những đỉnh nào?`,
        [chain.join(', '), lightPath.join(', '), chain.slice(0, 2).join(', ')],
        0,
        `Từ mỗi đỉnh đi xuống con có sz lớn nhất: ${chain.join(' → ')}. Các con khác là con ` +
          'nhẹ, mỗi con nhẹ mở một chuỗi riêng.',
      );
    }

    for (let j = chain.length - 1; j >= 0; j--) {
      const v = chain[j];
      const lights = adj[v].filter((w) => w !== par[v] && w !== heavy[v]);
      const before = cur;
      const beforeCnt = new Map(cnt);
      addValue(v);
      const kept =
        heavy[v] !== 0 ? `Dữ liệu cây con ${heavy[v]} (con nặng) vẫn giữ. ` : '';
      const cntText = factor(a[v])
        .map(([p]) => `cnt[${p}] = ${beforeCnt.get(p) ?? 0} → ${cnt.get(p)}`)
        .join(', ');
      const selfText =
        `${kept}Thêm a[${v}] = ${show(a[v])}` +
        (cntText ? `: ${cntText}, cur = ${before} → ${cur}.` : ': không đổi cnt.');
      if (lights.length === 0) ans[v] = cur;
      push(
        lights.length === 0 ? [...LN.addSelf, LN.ans] : LN.addSelf,
        lights.length === 0 ? `${selfText} ans[${v}] = ${cur}.` : selfText,
        board(chainSet, v, new Set([v]), lights.length === 0 ? v : null),
        v,
      );
      if (chainNo === 1 && v === chain[2] && factor(a[v]).length === 1 && before > 1) {
        const [[p, k]] = factor(a[v]);
        const c = beforeCnt.get(p) ?? 0;
        let dv = 1;
        for (const [, e] of factor(a[v])) dv *= e + 1;
        ask(
          `cur = ${before}, cnt[${p}] = ${c}. Thêm a[${v}] = ${show(a[v])}. cur thành bao nhiêu?`,
          [String(before * dv), String(cur), String(before + dv)],
          1,
          `Thừa số (cnt[${p}] + 1) đổi từ ${c + 1} thành ${c + k + 1}: ${before} / ${c + 1} × ` +
            `${c + k + 1} = ${cur}. Nhân thẳng với số ước của ${a[v]} là sai.`,
        );
      }
      for (const w of lights) {
        const from = tin[w];
        const to = tin[w] + sz[w] - 1;
        const fresh = new Set<number>();
        const b0 = cur;
        for (let t = from; t <= to; t++) {
          addValue(ver[t]);
          fresh.add(ver[t]);
        }
        const isLast = w === lights[lights.length - 1];
        if (isLast) ans[v] = cur;
        const posText = from === to ? `cột ${w}` : `${to - from + 1} cột liền nhau từ cột ${w}`;
        push(
          isLast ? [...LN.addLight, LN.ans] : LN.addLight,
          `Cây con nhẹ gốc ${w} là ${posText}: thêm lại từng đỉnh ${[...fresh].join(', ')}. ` +
            `cur = ${b0} → ${cur}.` +
            (isLast ? ` ans[${v}] = ${cur}, đã gọi addValue ${adds} lần.` : ''),
          board(chainSet, v, fresh, isLast ? v : null),
          v,
        );
        if (chainNo === 1 && j > 0 && w === lights[0] && lights.length === 1) {
          const heavyPart: number[] = [];
          for (let t = tin[heavy[v]]; t < tin[heavy[v]] + sz[heavy[v]]; t++) heavyPart.push(ver[t]);
          ask(
            `Đỉnh ${v} vừa thêm a[${v}]. Để cnt chứa đủ cây con gốc ${v}, còn phải thêm những đỉnh nào?`,
            [`Chỉ ${[...fresh].join(', ')}`, `${[...heavyPart, ...fresh].join(', ')}`, 'Không thêm đỉnh nào'],
            0,
            `Các đỉnh ${heavyPart.join(', ')} thuộc cây con nặng, đã nằm trong cnt từ các bước ` +
              `trước. Chỉ cây con nhẹ gốc ${w} là chưa có.`,
          );
        }
        if (chainNo === 1 && j === 0 && w === lights[0]) {
          ask(
            `Đỉnh ${v}: đã thêm a[${v}]. Còn phải gọi addValue cho bao nhiêu đỉnh nữa để đủ cây con gốc ${v}?`,
            [String(sz[v] - 1), String(sz[w]), String(sz[heavy[v]])],
            1,
            `Cây con nặng gốc ${heavy[v]} (${sz[heavy[v]]} đỉnh) đã có sẵn trong cnt. Chỉ thêm ` +
              `cây con nhẹ gốc ${w}: ${sz[w]} đỉnh, thay vì ${sz[v] - 1} đỉnh.`,
          );
        }
      }
    }

    const from = tin[top];
    const to = tin[top] + sz[top] - 1;
    for (let t = from; t <= to; t++) inSet.delete(ver[t]);
    for (const p of primes) cnt.set(p, 0);
    cur = 1;
    push(
      LN.clear,
      `Xong chuỗi của đỉnh ${top}: dọn cnt của ${to - from + 1} cột từ cột ${top} (cây con ` +
        `gốc ${top}), cur = 1 trước chuỗi sau.`,
      board(new Set(), null, new Set(), null),
    );
  }

  steps[steps.length - 1].description =
    `Cả cây gọi addValue ${adds} lần cho ${N} đỉnh: mỗi đỉnh một lần ở chuỗi của nó, cộng ` +
    'một lần cho mỗi con nhẹ trên đường từ nó lên gốc, kể cả chính nó.';
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'exam-tree-heavy',
  title: 'Số ước trên cây con: giữ con nặng, thêm lại con nhẹ',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace: () => traceFor(SAMPLE_A.length, SAMPLE_A, SAMPLE_EDGES),
};

export default viz;
