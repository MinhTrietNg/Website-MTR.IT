import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  TraceStep,
  VizEdge,
  VizGraph,
  VizInputValues,
} from '../types';
import {
  edgeListField,
  graphIssues,
  nodeCountField,
  readGraphInput,
  sameGraph,
} from '../algorithms-shared/graphInput';
import { graphFromEdges, layoutGraph } from '../algorithms-shared/layout';

const code = [
  'vector<int> adj[N];',
  'int num[N], low[N], t = 0;',
  'bool isCut[N];',
  'vector<pair<int, int>> bridges;',
  '',
  'void dfs(int u, int p) {',
  '    num[u] = low[u] = ++t;',
  '    int child = 0;',
  '    for (int v : adj[u]) {',
  '        if (v == p) continue;',
  '        if (num[v]) {',
  '            low[u] = min(low[u], num[v]); // cạnh ngược',
  '        } else {',
  '            dfs(v, u);',
  '            child++;',
  '            low[u] = min(low[u], low[v]);',
  '            if (low[v] > num[u]) bridges.push_back({u, v});',
  '            if (p != 0 && low[v] >= num[u]) isCut[u] = true;',
  '        }',
  '    }',
  '    if (p == 0 && child > 1) isCut[u] = true;',
  '}',
  '',
  '// main: dfs(1, 0);',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const i = lines.findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(needle);
  return i + 1;
};

const SAMPLE = {
  n: 8,
  edges: [[1, 2], [1, 3], [2, 3], [3, 4], [4, 5], [4, 6], [5, 6], [6, 7], [6, 8], [7, 8]],
};
// Id cạnh luôn viết đỉnh nhỏ trước, để tra được dù cạnh được nhập theo chiều nào.
const eid = (u: number, v: number): string => (u < v ? `${u}-${v}` : `${v}-${u}`);
const SAMPLE_EDGES: VizEdge[] = SAMPLE.edges.map(([u, v]) => ({
  id: eid(u, v),
  from: String(u),
  to: String(v),
}));
const SAMPLE_GRAPH: VizGraph = {
  directed: false,
  nodes: [
    { id: '1', x: 8, y: 14 },
    { id: '2', x: 8, y: 54 },
    { id: '3', x: 28, y: 34 },
    { id: '4', x: 48, y: 34 },
    { id: '5', x: 64, y: 12 },
    { id: '6', x: 64, y: 54 },
    { id: '7', x: 88, y: 36 },
    { id: '8', x: 88, y: 62 },
  ],
  edges: SAMPLE_EDGES,
};

/** Đồ thị của dữ liệu đang chạy (chưa có toạ độ). */
function dataOf(input?: VizInputValues) {
  const data = readGraphInput(input, SAMPLE, 2);
  return { data, plain: graphFromEdges(data.n, data.edges, { directed: false, edgeId: eid }) };
}

function graphFor(input: VizInputValues): VizGraph {
  const { data, plain } = dataOf(input);
  // Đúng đồ thị mẫu thì giữ hình vẽ tay; khác thì xếp theo tầng tính từ đỉnh 1 (gốc DFS).
  return sameGraph(data, SAMPLE) ? SAMPLE_GRAPH : layoutGraph(plain, { root: '1' });
}

/**
 * Gắn câu "đoán bước kế" vào bước vừa chụp (bước cuối của `steps`). Đáp án
 * đúng được chèn ở vị trí `pos` giữa các lựa chọn nhiễu đã lọc trùng. Bỏ qua
 * nếu đây là bước đầu, bước liền trước đã có câu hỏi, hoặc còn dưới 2 lựa chọn.
 */
function attachPredict(
  steps: TraceStep[],
  prompt: string,
  correct: string,
  wrong: string[],
  pos: number,
  explain?: string,
): void {
  const k = steps.length - 1;
  if (k <= 0 || steps[k - 1].predict) return;
  const choices = wrong
    .filter((w, i) => w !== correct && wrong.indexOf(w) === i)
    .slice(0, 3);
  choices.splice(Math.min(pos, choices.length), 0, correct);
  if (choices.length < 2) return;
  steps[k].predict = { prompt, choices, answer: choices.indexOf(correct), explain };
}

function buildTrace(input?: VizInputValues): TraceStep[] {
  const { data, plain } = dataOf(input);
  const N = data.n;
  const RAW = data.edges;
  const edges = plain.edges;
  const steps: TraceStep[] = [];
  // Đếm sự kiện để chọn điểm dừng "đoán bước kế".
  let backUp = 0;
  let treeReturns = 0;
  let bridgeCount = 0;
  const adj: number[][] = Array.from({ length: N + 1 }, () => []);
  for (const [u, v] of RAW) {
    adj[u].push(v);
    adj[v].push(u);
  }
  for (const a of adj) a.sort((x, y) => x - y);
  const num = Array<number>(N + 1).fill(0);
  const low = Array<number>(N + 1).fill(0);
  const isCut = Array<boolean>(N + 1).fill(false);
  const bridges: [number, number][] = [];
  const nodeSt: Record<string, NodeState> = {};
  const edgeSt: Record<string, EdgeState> = {};
  for (let v = 1; v <= N; v++) nodeSt[String(v)] = 'default';
  for (const e of edges) edgeSt[e.id] = 'default';
  const stack: string[] = [];
  let vars: Record<string, string> = {};
  let t = 0;

  const snap = (line: number, description: string, hlIdx: number[] = []) => {
    const badges: Record<string, string> = {};
    for (let v = 1; v <= N; v++) if (num[v]) badges[String(v)] = `${num[v]}/${low[v]}`;
    const arr = (title: string, a: number[]) => ({
      kind: 'array' as const,
      title,
      items: Array.from({ length: N }, (_, i) => ({
        label: String(i + 1),
        value: a[i + 1] ? String(a[i + 1]) : '-',
        state: hlIdx.includes(i + 1) ? ('active' as const) : ('default' as const),
      })),
    });
    steps.push({
      line,
      description,
      nodes: { ...nodeSt },
      edges: { ...edgeSt },
      badges,
      structures: [
        {
          kind: 'stack',
          title: 'Call stack',
          items: stack.map((s, i) => ({ label: s, state: i === stack.length - 1 ? 'active' : 'default' })),
        },
        arr('num[]', num),
        arr('low[]', low),
      ],
      variables: { ...vars, t: String(t) },
    });
  };

  // Trạng thái hiển thị của đỉnh khi không còn được xét.
  const restNode = (u: number): NodeState => (isCut[u] ? 'highlight' : 'visited');

  const dfs = (u: number, p: number) => {
    stack.push(`dfs(${u}, ${p})`);
    t++;
    num[u] = low[u] = t;
    nodeSt[String(u)] = 'active';
    vars = { u: String(u), p: String(p) };
    snap(
      L('num[u] = low[u] = ++t'),
      `Vào dfs(${u}, ${p}): num[${u}] = low[${u}] = ${t}` +
        (p ? ` (đi xuống từ cha ${p}).` : ' (gốc của cây DFS).'),
      [u],
    );
    let child = 0;
    for (const v of adj[u]) {
      if (v === p) continue;
      vars = { u: String(u), p: String(p), v: String(v), child: String(child) };
      if (num[v]) {
        const id = eid(u, v);
        const prev = edgeSt[id];
        if (num[v] < num[u]) {
          const old = low[u];
          low[u] = Math.min(low[u], num[v]);
          edgeSt[id] = 'active';
          snap(
            L('low[u] = min(low[u], num[v])'),
            `(${u}, ${v}) là cạnh ngược vì ${v} đã thăm và là tổ tiên của ${u} ` +
              `(num[${v}] = ${num[v]} < num[${u}] = ${num[u]}). Cập nhật low[${u}] = min(${old}, ${num[v]}) = ${low[u]}.`,
            [u],
          );
          if (++backUp === 2) {
            attachPredict(
              steps,
              `Trong \`dfs(${u}, ${p})\`, xét $v = ${v}$ (đã thăm). Sau bước này \`low[${u}]\` bằng mấy?`,
              String(low[u]),
              [String(old), String(num[p]), String(num[v] + 1)],
              1,
              `${v} đã thăm và không phải cha nên (${u}, ${v}) là cạnh ngược: ` +
                `low[${u}] = min(${old}, num[${v}] = ${num[v]}) = ${low[u]}.`,
            );
          }
          edgeSt[id] = prev;
        } else {
          snap(
            L('low[u] = min(low[u], num[v])'),
            `Đỉnh ${v} đã thăm và là hậu duệ của ${u} (num[${v}] = ${num[v]} > num[${u}] = ${num[u]}), ` +
              `nên low[${u}] = min(${low[u]}, ${num[v]}) giữ nguyên.`,
          );
        }
        continue;
      }
      edgeSt[eid(u, v)] = 'tree';
      nodeSt[String(u)] = 'frontier';
      snap(L('dfs(v, u);'), `Đỉnh ${v} chưa thăm nên (${u}, ${v}) là cạnh cây. Đi xuống dfs(${v}, ${u}).`);
      dfs(v, u);
      child++;
      nodeSt[String(u)] = 'active';
      const old = low[u];
      low[u] = Math.min(low[u], low[v]);
      vars = { u: String(u), p: String(p), v: String(v), child: String(child) };
      const isBridge = low[v] > num[u];
      if (isBridge) {
        bridges.push([u, v]);
        edgeSt[eid(u, v)] = 'highlight';
      }
      let msg =
        `Quay về ${u} từ ${v}: low[${u}] = min(${old}, low[${v}] = ${low[v]}) = ${low[u]}. `;
      msg += isBridge
        ? `low[${v}] = ${low[v]} > num[${u}] = ${num[u]} nên cây con gốc ${v} không có cạnh ngược ` +
          `nào lên tới ${u} hay tổ tiên của ${u}: (${u}, ${v}) là cầu. `
        : `low[${v}] = ${low[v]} ≤ num[${u}] = ${num[u]} nên (${u}, ${v}) không phải cầu. `;
      if (p !== 0) {
        if (low[v] >= num[u]) {
          isCut[u] = true;
          msg += `low[${v}] ≥ num[${u}] nên bỏ ${u} thì cây con gốc ${v} bị tách rời: ${u} là khớp.`;
        } else {
          msg += `low[${v}] < num[${u}] nên cây con gốc ${v} vẫn nối được lên trên ${u}.`;
        }
      } else {
        msg += `Đỉnh ${u} là gốc nên điều kiện khớp được xét riêng, theo số con (hiện child = ${child}).`;
      }
      snap(isBridge ? L('bridges.push_back') : L('if (p != 0 && low[v]'), msg, [u, v]);
      treeReturns++;
      if (isBridge) bridgeCount++;
      // Hỏi ở lần quay về đầu tiên (không cầu) và lần tìm ra cầu đầu tiên.
      if (p !== 0 && (treeReturns === 1 || (isBridge && bridgeCount === 1))) {
        const combos = [
          `Cầu; ${u} là khớp`,
          `Không phải cầu; ${u} là khớp`,
          `Cầu; ${u} không phải khớp`,
          `Không phải cầu; ${u} không phải khớp`,
        ];
        const correct = combos[(isBridge ? 0 : 1) + (isCut[u] ? 0 : 2)];
        attachPredict(
          steps,
          `\`dfs(${v}, ${u})\` vừa kết thúc, quay về ${u}. Kết luận gì về cạnh (${u}, ${v}) và đỉnh ${u}?`,
          correct,
          combos,
          treeReturns === 1 ? 3 : 0,
          `low[${v}] = ${low[v]}, num[${u}] = ${num[u]}: cầu khi low[v] > num[u], ` +
            'khớp (u không phải gốc) khi low[v] ≥ num[u].',
        );
      }
    }
    if (p === 0) {
      if (child > 1) isCut[u] = true;
      vars = { u: String(u), p: String(p), child: String(child) };
      snap(
        L('if (p == 0 && child > 1)'),
        `Gốc ${u} có ${child} con trong cây DFS (child = ${child})` +
          (child > 1
            ? ', nhiều hơn 1 nên gốc là khớp.'
            : '. Bỏ gốc không làm tách cây, nên gốc không phải khớp.'),
      );
      const first = adj[u].find((x) => x !== p) ?? u;
      attachPredict(
        steps,
        `Gốc ${u} đã duyệt xong mọi đỉnh kề. Đỉnh ${u} có là khớp không?`,
        child > 1 ? `Có: gốc có ${child} con trong cây DFS` : 'Không: gốc chỉ có 1 con trong cây DFS',
        [
          `Có: low[${first}] ≥ num[${u}]`,
          child > 1 ? 'Không: gốc không bao giờ là khớp' : `Có: gốc có ${adj[u].length} đỉnh kề`,
        ],
        1,
        'Gốc xét riêng theo số con trong cây DFS: chỉ là khớp khi có từ 2 con trở lên.',
      );
    }
    nodeSt[String(u)] = restNode(u);
    stack.pop();
  };

  snap(
    L('void dfs(int u, int p)'),
    `Đồ thị vô hướng ${N} đỉnh. Chạy DFS từ đỉnh 1, ghi num (thứ tự thăm) và low của mỗi đỉnh. ` +
      'Nhãn trên đỉnh có dạng num/low.',
  );
  dfs(1, 0);
  vars = {};
  for (let v = 1; v <= N; v++) nodeSt[String(v)] = isCut[v] ? 'highlight' : 'done';
  const cuts: number[] = [];
  for (let v = 1; v <= N; v++) if (isCut[v]) cuts.push(v);
  const cutText = cuts.length > 0 ? `khớp là ${cuts.join(', ')}` : 'không có khớp';
  const bridgeText =
    bridges.length > 0 ? `cầu là ${bridges.map(([a, b]) => `(${a}, ${b})`).join(', ')}` : 'không có cầu';
  const moral =
    cuts.length > 0 && bridges.length > 0
      ? 'Xóa một khớp hoặc một cầu bất kỳ đều làm đồ thị mất liên thông.'
      : cuts.length > 0
        ? 'Xóa một khớp bất kỳ làm đồ thị mất liên thông; không có cầu vì cạnh nào cũng nằm trên một chu trình.'
        : bridges.length > 0
          ? 'Xóa một cầu bất kỳ làm đồ thị mất liên thông.'
          : 'Xóa một đỉnh hay một cạnh bất kỳ thì đồ thị vẫn liên thông.';
  snap(L('// main: dfs(1, 0);'), `Kết quả: ${cutText}; ${bridgeText}. ${moral}`);
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'bridges-articulation',
  title: 'Khớp và cầu (Tarjan num/low)',
  code,
  graph: SAMPLE_GRAPH,
  graphFor,
  input: {
    fields: [nodeCountField(SAMPLE.n), edgeListField({ sample: SAMPLE.edges })],
    check: (v) =>
      graphIssues(v, {
        directed: false,
        source: false,
        duplicateWhy:
          'Hai cạnh song song thì không cạnh nào là cầu, nhưng code mẫu bỏ qua đỉnh cha bằng `v == p` nên sẽ kết luận sai; vì vậy mỗi cặp đỉnh chỉ nhập một cạnh',
        connectedWhy: 'Code mẫu chỉ gọi dfs(1, 0) nên chỉ duyệt được các đỉnh nối với đỉnh 1',
      }),
  },
  legend: [
    { kind: 'node', state: 'active', label: 'Đỉnh đang xét' },
    { kind: 'node', state: 'frontier', label: 'Đang chờ trên call stack' },
    { kind: 'node', state: 'visited', label: 'Đã duyệt xong' },
    { kind: 'node', state: 'highlight', label: 'Khớp' },
    { kind: 'edge', state: 'tree', label: 'Cạnh cây DFS' },
    { kind: 'edge', state: 'active', label: 'Cạnh ngược đang xét' },
    { kind: 'edge', state: 'highlight', label: 'Cầu' },
  ],
  buildTrace,
};

export default viz;
