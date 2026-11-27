import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  TraceStep,
  VizEdge,
} from '../types';

const code = [
  'struct Edge { int u, v, w; };',
  'const long long INF = 1e18;',
  'long long dist[N];',
  '',
  'bool bellmanFord(int n, int s, const vector<Edge>& e) {',
  '    fill(dist + 1, dist + n + 1, INF);',
  '    dist[s] = 0;',
  '    for (int it = 1; it <= n - 1; it++) {',
  '        bool changed = false;',
  '        for (auto [u, v, w] : e) {',
  '            if (dist[u] == INF) continue; // chưa tới được u',
  '            if (dist[u] + w < dist[v]) {',
  '                dist[v] = dist[u] + w;',
  '                changed = true;',
  '            }',
  '        }',
  '        if (!changed) break; // không còn cập nhật: dừng sớm',
  '    }',
  '    // còn relax được sau n - 1 vòng -> có chu trình âm',
  '    for (auto [u, v, w] : e)',
  '        if (dist[u] != INF && dist[u] + w < dist[v]) return false;',
  '    return true;',
  '}',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const i = lines.findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(needle);
  return i + 1;
};

const N = 6;
const S = 1;
// Thứ tự cạnh cố ý không thuận lợi để cần nhiều vòng.
const RAW: [number, number, number][] = [
  [2, 4, -1], [4, 6, 3], [5, 4, -2], [3, 2, -2],
  [3, 5, 3], [5, 6, 4], [1, 2, 6], [1, 3, 5],
];
const edges: VizEdge[] = RAW.map(([u, v, w]) => ({
  id: `${u}-${v}`,
  from: String(u),
  to: String(v),
  weight: w,
}));

function buildTrace(): TraceStep[] {
  const steps: TraceStep[] = [];
  const INF = Number.POSITIVE_INFINITY;
  const dist = Array<number>(N + 1).fill(INF);
  const pred = Array<string>(N + 1).fill('');
  let nodeHl: Record<string, NodeState> = {};
  let curEdge = -1;
  const doneEdges = new Set<number>();
  let vars: Record<string, string> = {};
  const fmt = (d: number): string => (d === INF ? '∞' : String(d));

  const snap = (line: number, description: string, changedV = 0) => {
    const nodes: Record<string, NodeState> = {};
    for (let v = 1; v <= N; v++) nodes[String(v)] = dist[v] === INF ? 'default' : 'visited';
    nodes[String(S)] = 'highlight';
    Object.assign(nodes, nodeHl);
    const es: Record<string, EdgeState> = {};
    for (const e of edges) es[e.id] = 'default';
    for (let v = 1; v <= N; v++) if (pred[v]) es[pred[v]] = 'tree';
    if (curEdge >= 0) es[edges[curEdge].id] = 'active';
    const badges: Record<string, string> = {};
    for (let v = 1; v <= N; v++) badges[String(v)] = `d=${fmt(dist[v])}`;
    steps.push({
      line,
      description,
      nodes,
      edges: es,
      badges,
      structures: [
        {
          kind: 'list',
          title: 'Danh sách cạnh (u, v, w)',
          items: RAW.map(([u, v, w], i) => ({
            label: `${u}→${v}`,
            value: `w=${w}`,
            state: i === curEdge ? 'active' : doneEdges.has(i) ? 'removed' : 'default',
          })),
        },
        {
          kind: 'array',
          title: 'dist[]',
          items: Array.from({ length: N }, (_, i) => ({
            label: String(i + 1),
            value: fmt(dist[i + 1]),
            state: changedV === i + 1 ? 'new' : 'default',
          })),
        },
      ],
      variables: { ...vars },
    });
  };

  snap(L('bool bellmanFord'), 'Đồ thị có hướng 6 đỉnh, có cạnh trọng số âm. Tìm đường đi ngắn nhất từ đỉnh 1.');
  dist[S] = 0;
  snap(
    L('dist[s] = 0;'),
    'Gán dist[i] = ∞ cho mọi đỉnh i, riêng dist[1] = 0. Dijkstra không dùng được vì có cạnh âm.',
    S,
  );

  let rounds = 0;
  for (let it = 1; it <= N - 1; it++) {
    rounds = it;
    let changed = false;
    doneEdges.clear();
    curEdge = -1;
    nodeHl = {};
    vars = { it: String(it), changed: 'false' };
    snap(
      L('bool changed = false;'),
      `Vòng ${it}: duyệt lần lượt cả ${RAW.length} cạnh và thử nới (relax) từng cạnh.`,
    );
    for (let i = 0; i < RAW.length; i++) {
      const [u, v, w] = RAW[i];
      curEdge = i;
      nodeHl = { [String(u)]: 'active', [String(v)]: 'frontier' };
      vars = { it: String(it), changed: String(changed), u: String(u), v: String(v), w: String(w) };
      if (dist[u] === INF) {
        snap(L('if (dist[u] == INF) continue;'), `Cạnh ${u} → ${v}: dist[${u}] = ∞, chưa tới được đỉnh ${u} nên bỏ qua.`);
      } else if (dist[u] + w < dist[v]) {
        const old = dist[v];
        dist[v] = dist[u] + w;
        pred[v] = `${u}-${v}`;
        changed = true;
        vars = { ...vars, changed: 'true' };
        snap(
          L('dist[v] = dist[u] + w;'),
          `Cạnh ${u} → ${v}: dist[${u}] + w = ${dist[u]} + (${w}) = ${dist[v]} < dist[${v}] = ${fmt(old)}, ` +
            `cập nhật dist[${v}] = ${dist[v]}.` +
            (w < 0 && old !== INF ? ' Cạnh âm làm đường đi qua nhiều cạnh hơn lại ngắn hơn.' : ''),
          v,
        );
      } else {
        snap(
          L('if (dist[u] + w < dist[v])'),
          `Cạnh ${u} → ${v}: dist[${u}] + w = ${dist[u]} + (${w}) = ${dist[u] + w} ≥ dist[${v}] = ${fmt(dist[v])}, ` +
            'không cải thiện.',
        );
      }
      doneEdges.add(i);
    }
    curEdge = -1;
    nodeHl = {};
    vars = { it: String(it), changed: String(changed) };
    if (!changed) {
      snap(
        L('if (!changed) break;'),
        `Vòng ${it} không cập nhật dist nào, nên các vòng sau cũng không đổi gì. ` +
          `Dừng sớm sau ${it} vòng, không cần chạy đủ ${N - 1} vòng.`,
      );
      break;
    }
    snap(L('if (!changed) break;'), `Kết thúc vòng ${it}: có cập nhật nên còn phải chạy vòng tiếp theo.`);
  }

  doneEdges.clear();
  vars = { 'số vòng': String(rounds) };
  let neg = false;
  for (const [u, v, w] of RAW) if (dist[u] !== INF && dist[u] + w < dist[v]) neg = true;
  snap(
    L('if (dist[u] != INF && dist[u] + w < dist[v]) return false;'),
    neg
      ? 'Vẫn còn cạnh nới được, nên đồ thị có chu trình âm.'
      : 'Kiểm tra chu trình âm: không cạnh nào còn nới được, nên đồ thị không có chu trình âm.',
  );
  const res = Array.from({ length: N }, (_, i) => `dist[${i + 1}] = ${fmt(dist[i + 1])}`);
  snap(
    L('return true;'),
    `Kết quả: ${res.join(', ')}. Các cạnh được tô tạo thành cây đường đi ngắn nhất gốc 1.`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'bellman-ford',
  title: 'Bellman-Ford (cạnh âm)',
  code,
  graph: {
    directed: true,
    nodes: [
      { id: '1', x: 8, y: 35 },
      { id: '2', x: 35, y: 10 },
      { id: '3', x: 35, y: 60 },
      { id: '4', x: 64, y: 10 },
      { id: '5', x: 64, y: 60 },
      { id: '6', x: 92, y: 35 },
    ],
    edges,
  },
  legend: [
    { kind: 'node', state: 'highlight', label: 'Đỉnh nguồn' },
    { kind: 'node', state: 'active', label: 'Đầu cạnh u đang xét' },
    { kind: 'node', state: 'frontier', label: 'Cuối cạnh v đang xét' },
    { kind: 'node', state: 'visited', label: 'Đã có dist hữu hạn' },
    { kind: 'edge', state: 'active', label: 'Cạnh đang nới (relax)' },
    { kind: 'edge', state: 'tree', label: 'Cạnh trên đường đi ngắn nhất hiện tại' },
  ],
  buildTrace,
};

export default viz;
