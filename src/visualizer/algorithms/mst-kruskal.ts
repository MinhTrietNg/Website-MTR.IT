import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  StructureItem,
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
  'struct Edge { int u, v, w; };',
  'int par[N];',
  '',
  'int find(int x) {',
  '    return par[x] == x ? x : par[x] = find(par[x]);',
  '}',
  '',
  'long long kruskal(int n, vector<Edge>& e) {',
  '    stable_sort(e.begin(), e.end(), [](const Edge& a, const Edge& b) {',
  '        return a.w < b.w;',
  '    });',
  '    for (int i = 1; i <= n; i++) par[i] = i;',
  '    long long total = 0;',
  '    int cnt = 0;',
  '    for (auto [u, v, w] : e) {',
  '        int a = find(u), b = find(v);',
  '        if (a == b) continue; // u, v đã liên thông -> tạo chu trình',
  '        par[b] = a;',
  '        total += w;',
  '        cnt++;',
  '        if (cnt == n - 1) break; // đủ n - 1 cạnh',
  '    }',
  '    return total;',
  '}',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const i = lines.findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(needle);
  return i + 1;
};

const SAMPLE = {
  n: 7,
  edges: [
    [1, 2, 4], [1, 3, 3], [2, 3, 6], [2, 4, 5], [3, 4, 2], [2, 5, 7],
    [4, 5, 4], [4, 6, 6], [3, 6, 8], [5, 7, 3], [6, 7, 5], [5, 6, 9],
  ],
};
const SAMPLE_EDGES: VizEdge[] = SAMPLE.edges.map(([u, v, w]) => ({
  id: `${u}-${v}`,
  from: String(u),
  to: String(v),
  weight: w,
}));
const SAMPLE_GRAPH: VizGraph = {
  directed: false,
  nodes: [
    { id: '1', x: 10, y: 30 },
    { id: '2', x: 30, y: 10 },
    { id: '3', x: 30, y: 50 },
    { id: '4', x: 55, y: 30 },
    { id: '5', x: 75, y: 10 },
    { id: '6', x: 75, y: 52 },
    { id: '7', x: 92, y: 30 },
  ],
  edges: SAMPLE_EDGES,
};

/** Đồ thị của dữ liệu đang chạy (chưa có toạ độ). */
function dataOf(input?: VizInputValues) {
  const data = readGraphInput(input, SAMPLE, 3);
  return { data, plain: graphFromEdges(data.n, data.edges, { directed: false, weighted: true }) };
}

function graphFor(input: VizInputValues): VizGraph {
  const { data, plain } = dataOf(input);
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
  const par: number[] = Array.from({ length: N + 1 }, (_, i) => i);
  const sorted = RAW.map(([u, v, w]) => ({ u, v, w, id: `${u}-${v}` }));
  sorted.sort((a, b) => a.w - b.w); // Array.prototype.sort ổn định (ES2019+)
  const edgeSt: Record<string, EdgeState> = {};
  for (const e of edges) edgeSt[e.id] = 'default';
  const itemSt: StructureItem['state'][] = sorted.map(() => 'default');
  let nodeHl: Record<string, NodeState> = {};
  let vars: Record<string, string> = {};
  let showSorted = false;
  const inTree = new Set<number>();

  const find = (x: number): number => {
    if (par[x] === x) return x;
    par[x] = find(par[x]);
    return par[x];
  };

  const snap = (line: number | number[], description: string, changed: number[] = []) => {
    const nodes: Record<string, NodeState> = {};
    for (let v = 1; v <= N; v++) nodes[String(v)] = inTree.has(v) ? 'visited' : 'default';
    Object.assign(nodes, nodeHl);
    const list = showSorted ? sorted : RAW.map(([u, v, w]) => ({ u, v, w, id: `${u}-${v}` }));
    steps.push({
      line,
      description,
      nodes,
      edges: { ...edgeSt },
      structures: [
        {
          kind: 'list',
          title: showSorted ? 'Cạnh đã sắp theo w' : 'Danh sách cạnh (chưa sắp)',
          items: list.map((e, i) => ({
            label: `(${e.u}, ${e.v})`,
            value: `w=${e.w}`,
            state: showSorted ? itemSt[i] : 'default',
          })),
        },
        {
          kind: 'array',
          title: 'par[]',
          items: Array.from({ length: N }, (_, i) => ({
            label: String(i + 1),
            value: String(par[i + 1]),
            state: changed.includes(i + 1) ? 'new' : 'default',
          })),
        },
      ],
      variables: { ...vars },
    });
  };

  snap(
    L('long long kruskal'),
    `Đồ thị vô hướng ${N} đỉnh, ${RAW.length} cạnh có trọng số. Cần tìm cây khung nhỏ nhất.`,
  );
  showSorted = true;
  snap(
    L('stable_sort'),
    'Sắp xếp các cạnh tăng dần theo trọng số. Thuật toán tham lam luôn thử cạnh rẻ nhất còn lại trước.',
  );
  let total = 0;
  let cnt = 0;
  vars = { total: '0', cnt: '0' };
  snap(
    [L('par[i] = i'), L('long long total'), L('int cnt')],
    'Ban đầu mỗi đỉnh là một thành phần riêng: par[i] = i. Gán total = 0, cnt = 0.',
    Array.from({ length: N }, (_, i) => i + 1),
  );

  for (let i = 0; i < sorted.length; i++) {
    const { u, v, w, id } = sorted[i];
    itemSt[i] = 'active';
    edgeSt[id] = 'active';
    nodeHl = { [String(u)]: 'active', [String(v)]: 'active' };
    vars = { ...vars, u: String(u), v: String(v), w: String(w) };
    snap(L('for (auto [u, v, w] : e)'), `Xét cạnh (${u}, ${v}) có trọng số ${w}, rẻ nhất trong các cạnh còn lại.`);
    const before = par.slice();
    const a = find(u);
    const b = find(v);
    const changed: number[] = [];
    for (let k = 1; k <= N; k++) if (par[k] !== before[k]) changed.push(k);
    vars = { ...vars, a: String(a), b: String(b) };
    snap(
      L('int a = find(u)'),
      `find(${u}) = ${a}, find(${v}) = ${b}` +
        (a === b ? ': cùng gốc.' : ': khác gốc, tức hai đỉnh đang ở hai thành phần khác nhau.'),
      changed,
    );
    // Câu hỏi nhận hay loại cạnh ở i = 3, 5, 6 (i = 5 là cạnh bị loại). Câu hỏi
    // gốc cũ chỉ hỏi tại đỉnh tự là gốc nên quá hiển nhiên, đã tắt.
    if (i === 3 && a !== b) {
      // Cạnh đầu tiên được nhận quá hiển nhiên: hỏi `total` sau khi nhận.
      attachPredict(
        steps,
        `\`find(${u})\` = ${a}, \`find(${v})\` = ${b}. Nếu nhận cạnh (${u}, ${v}) w = ${w}, ` +
          '`total` sau bước nhận bằng mấy?',
        `total = ${total} + ${w} = ${total + w}`,
        [`total = ${total}, không đổi`, `total = ${w}`, `total = ${total} + ${2 * w} = ${total + 2 * w}`],
        0,
        `Khác gốc nên cạnh được nhận và cộng trọng số vào total: ${total} + ${w} = ${total + w}.`,
      );
    } else if (i === 3 || i === 5 || i === 6) {
      const keep = `Nhận cạnh (${u}, ${v})`;
      const drop = `Loại cạnh (${u}, ${v})`;
      attachPredict(
        steps,
        `Cạnh (${u}, ${v}) w = ${w} có được nhận vào cây khung không?`,
        a === b ? drop : keep,
        [a === b ? keep : drop],
        i === 6 ? 1 : 0,
        a === b
          ? `${u} và ${v} cùng gốc ${a} nên đã liên thông; thêm cạnh sẽ tạo chu trình dù trọng số nhỏ.`
          : `Gốc của ${u} là ${a}, của ${v} là ${b}: khác thành phần nên cạnh không tạo chu trình và được nhận.`,
      );
    }
    if (a === b) {
      itemSt[i] = 'removed';
      edgeSt[id] = 'rejected';
      snap(
        L('if (a == b) continue'),
        `Loại cạnh (${u}, ${v}): ${u} và ${v} đã liên thông qua các cạnh đã chọn, ` +
          'thêm cạnh này sẽ tạo chu trình.',
      );
      continue;
    }
    par[b] = a;
    snap(L('par[b] = a;'), `Gộp hai thành phần: gán par[${b}] = ${a}.`, [b]);
    total += w;
    cnt++;
    itemSt[i] = 'new';
    edgeSt[id] = 'tree';
    inTree.add(u);
    inTree.add(v);
    nodeHl = {};
    vars = { ...vars, total: String(total), cnt: String(cnt) };
    snap(
      [L('total += w;'), L('cnt++;')],
      `Nhận cạnh (${u}, ${v}) vào cây khung: total = ${total - w} + ${w} = ${total}, cnt = ${cnt}.`,
    );
    if (cnt === N - 1) {
      for (let k = i + 1; k < sorted.length; k++) edgeSt[sorted[k].id] = 'muted';
      snap(
        L('if (cnt == n - 1) break;'),
        sorted.length - i - 1 > 0
          ? `cnt = ${cnt} = n - 1 nên cây khung đã đủ cạnh. Dừng sớm, bỏ qua ` +
              `${sorted.length - i - 1} cạnh còn lại.`
          : `cnt = ${cnt} = n - 1 nên cây khung đã đủ cạnh. Đây cũng là cạnh cuối của danh sách.`,
      );
      break;
    }
  }
  nodeHl = {};
  vars = { total: String(total), cnt: String(cnt) };
  const treeEdges = sorted.filter((e) => edgeSt[e.id] === 'tree').map((e) => `(${e.u}, ${e.v})`);
  snap(
    L('return total;'),
    `Kết quả: cây khung nhỏ nhất gồm ${treeEdges.join(', ')} với tổng trọng số ${total}.`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'mst-kruskal',
  title: 'Kruskal: cây khung nhỏ nhất',
  code,
  graph: SAMPLE_GRAPH,
  graphFor,
  input: {
    fields: [
      nodeCountField(SAMPLE.n, true),
      edgeListField({
        sample: SAMPLE.edges,
        weight: {
          min: 1,
          max: 99,
          why:
            'vì mô phỏng này chỉ nhận trọng số nguyên dương gọn trong hai chữ số để nhãn vừa trên hình ' +
            '(bản thân Kruskal vẫn đúng với trọng số bất kỳ)',
        },
      }),
    ],
    check: (v) =>
      graphIssues(v, {
        directed: false,
        weighted: true,
        source: false,
        connectedWhy: 'Đồ thị không liên thông thì không có cây khung, và code mẫu sẽ trả về tổng của một rừng',
      }),
  },
  legend: [
    { kind: 'node', state: 'active', label: 'Hai đầu cạnh đang xét' },
    { kind: 'node', state: 'visited', label: 'Đỉnh đã nối vào cây' },
    { kind: 'edge', state: 'active', label: 'Cạnh đang xét' },
    { kind: 'edge', state: 'tree', label: 'Cạnh được chọn' },
    { kind: 'edge', state: 'rejected', label: 'Cạnh tạo chu trình (loại)' },
    { kind: 'edge', state: 'muted', label: 'Cạnh không cần xét' },
  ],
  buildTrace,
};

export default viz;
