import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  TraceStep,
  VizEdge,
} from '../types';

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

const N = 8;
const RAW: [number, number][] = [
  [1, 2], [1, 3], [2, 3], [3, 4], [4, 5], [4, 6], [5, 6], [6, 7], [6, 8], [7, 8],
];
const edges: VizEdge[] = RAW.map(([u, v]) => ({ id: `${u}-${v}`, from: String(u), to: String(v) }));
const eid = (u: number, v: number): string => (u < v ? `${u}-${v}` : `${v}-${u}`);

function buildTrace(): TraceStep[] {
  const steps: TraceStep[] = [];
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
    }
    nodeSt[String(u)] = restNode(u);
    stack.pop();
  };

  snap(
    L('void dfs(int u, int p)'),
    'Đồ thị vô hướng 8 đỉnh. Chạy DFS từ đỉnh 1, ghi num (thứ tự thăm) và low của mỗi đỉnh. ' +
      'Nhãn trên đỉnh có dạng num/low.',
  );
  dfs(1, 0);
  vars = {};
  for (let v = 1; v <= N; v++) nodeSt[String(v)] = isCut[v] ? 'highlight' : 'done';
  const cuts: number[] = [];
  for (let v = 1; v <= N; v++) if (isCut[v]) cuts.push(v);
  snap(
    L('// main: dfs(1, 0);'),
    `Kết quả: khớp là ${cuts.join(', ')}; cầu là ${bridges.map(([a, b]) => `(${a}, ${b})`).join(', ')}. ` +
      'Xóa một khớp hoặc một cầu bất kỳ đều làm đồ thị mất liên thông.',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'bridges-articulation',
  title: 'Khớp và cầu (Tarjan num/low)',
  code,
  graph: {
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
    edges,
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
