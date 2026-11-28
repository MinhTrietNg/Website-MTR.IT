import type { AlgorithmVisualization, StructureView, VizGraph } from '../types';
import {
  INF_TEXT,
  TraceRecorder,
  arrayView,
  buildAdjacency,
  lineFinder,
} from '../algorithms-shared/trace';

const code = `// adj[u] chứa cặp (v, w): cạnh u - v trọng số w > 0
using ll = long long;
const ll INF = 1e18;
vector<pair<int, int>> adj[N];
ll dist[N];

void dijkstra(int s) {
    fill(dist, dist + n + 1, INF);
    priority_queue<pair<ll, int>, vector<pair<ll, int>>,
                   greater<pair<ll, int>>> pq;
    dist[s] = 0;
    pq.push({0, s});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > dist[u]) continue; // phần tử lỗi thời
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
}`;

const graph: VizGraph = {
  directed: false,
  nodes: [
    { id: '1', x: 10, y: 35 },
    { id: '2', x: 32, y: 12 },
    { id: '3', x: 32, y: 58 },
    { id: '4', x: 56, y: 35 },
    { id: '5', x: 70, y: 10 },
    { id: '6', x: 70, y: 60 },
    { id: '7', x: 90, y: 35 },
  ],
  edges: [
    { id: 'e12', from: '1', to: '2', weight: 4 },
    { id: 'e13', from: '1', to: '3', weight: 1 },
    { id: 'e32', from: '3', to: '2', weight: 2 },
    { id: 'e24', from: '2', to: '4', weight: 5 },
    { id: 'e34', from: '3', to: '4', weight: 8 },
    { id: 'e25', from: '2', to: '5', weight: 10 },
    { id: 'e45', from: '4', to: '5', weight: 2 },
    { id: 'e46', from: '4', to: '6', weight: 3 },
    { id: 'e57', from: '5', to: '7', weight: 3 },
    { id: 'e67', from: '6', to: '7', weight: 6 },
  ],
};

interface PqEntry {
  d: number;
  u: string;
}

function buildTrace() {
  const L = lineFinder(code);
  const adj = buildAdjacency(graph);
  const ids = graph.nodes.map((n) => n.id);
  const rec = new TraceRecorder(graph);
  const dist: Record<string, number> = {};
  for (const id of ids) dist[id] = Infinity;
  const parentEdge: Record<string, string> = {};
  let pq: PqEntry[] = [];
  const s = '1';
  const fmt = (x: number) => (Number.isFinite(x) ? String(x) : INF_TEXT);
  const sortPq = () => {
    pq = [...pq].sort((a, b) => a.d - b.d || Number(a.u) - Number(b.u));
  };

  const view = (
    mark?: string,
    pqMark?: { entry: PqEntry; state: 'new' | 'active' | 'removed' },
  ): StructureView[] => [
    {
      kind: 'heap',
      title: 'priority_queue (dist, đỉnh), nhỏ nhất ở đầu',
      items: pq.map((e) => ({
        label: e.u,
        value: String(e.d),
        state: pqMark && pqMark.entry === e ? pqMark.state : 'default',
      })),
    },
    arrayView('dist[]', ids, (id) => fmt(dist[id]), mark),
  ];
  const setBadge = (id: string) => {
    rec.badges[id] = `d=${fmt(dist[id])}`;
  };

  rec.snap(L('fill(dist'), `Gán dist[v] = ${INF_TEXT} cho mọi đỉnh v. Đỉnh nguồn là ${s}.`, view(), { s });
  dist[s] = 0;
  setBadge(s);
  rec.nodes[s] = 'frontier';
  rec.snap(L('dist[s] = 0'), `Đặt dist[${s}] = 0.`, view(s), { s });
  const first = { d: 0, u: s };
  pq.push(first);
  rec.snap(L('pq.push({0, s})'), `Đẩy cặp (0, ${s}) vào priority_queue.`, view(undefined, { entry: first, state: 'new' }), { s });

  // Mỗi lượt lấy phần tử nhỏ nhất (top, pop, kiểm tra lỗi thời) là một bước;
  // mỗi cạnh (xét, nới, cập nhật dist, đẩy vào pq) là một bước.
  const popLines = [L('auto [d, u] = pq.top()'), L('pq.pop()'), L('if (d > dist[u]) continue')];
  while (pq.length > 0) {
    const top = pq[0];
    const { d, u } = top;
    if (d > dist[u]) {
      rec.snap(popLines, `Phần tử lỗi thời: lấy (${d}, ${u}) nhỏ nhất ra khỏi priority_queue, nhưng d = ${d} > dist[${u}] = ${dist[u]}. Đỉnh ${u} đã được chốt bằng đường ngắn hơn, nên bỏ qua (continue). Không xóa được phần tử cũ khi nới nên cặp này vẫn nằm lại trong hàng đợi.`, view(u, { entry: top, state: 'removed' }), { d: String(d), u });
      pq.shift();
      continue;
    }
    rec.snap(popLines.slice(0, 2), `Lấy (${d}, ${u}) nhỏ nhất ra khỏi priority_queue.`, view(undefined, { entry: top, state: 'removed' }), { d: String(d), u });
    pq.shift();
    rec.nodes[u] = 'active';
    rec.snap(popLines[2], `d = dist[${u}] = ${d}, phần tử còn hợp lệ. Khoảng cách tới ${u} đã chốt, vì mọi phần tử còn lại trong hàng đợi đều ≥ ${d} và trọng số dương. Xét các cạnh ra khỏi ${u}.`, view(u), { d: String(d), u });
    for (const { to: v, edgeId, weight: w } of adj.get(u) ?? []) {
      const prev = rec.edges[edgeId];
      const vars = { d: String(d), u, v, w: String(w) };
      const cand = dist[u] + w;
      if (cand < dist[v]) {
        const before = fmt(dist[v]);
        const old = parentEdge[v];
        if (old && old !== edgeId) rec.edges[old] = 'rejected';
        parentEdge[v] = edgeId;
        rec.edges[edgeId] = 'tree';
        dist[v] = cand;
        setBadge(v);
        if (rec.nodes[v] !== 'done') rec.nodes[v] = 'frontier';
        const entry = { d: cand, u: v };
        pq.push(entry);
        sortPq();
        const replaced = old ? ` Đường cũ tới ${v} bị thay thế.` : '';
        rec.snap(
          [L('for (auto [v, w] : adj[u])'), L('if (dist[u] + w < dist[v])'), L('dist[v] = dist[u] + w'), L('pq.push({dist[v], v})')],
          `Cạnh (${u}, ${v}) trọng số ${w}: ${dist[u]} + ${w} = ${cand} < dist[${v}] = ${before} nên nới được. Gán dist[${v}] = ${cand} và đẩy (${cand}, ${v}) vào priority_queue.${replaced}`,
          view(v, { entry, state: 'new' }),
          vars,
        );
      } else {
        if (prev !== 'tree') rec.edges[edgeId] = 'active';
        const why = rec.nodes[v] === 'done' ? ` Đỉnh ${v} đã chốt từ trước.` : '';
        rec.snap(
          [L('for (auto [v, w] : adj[u])'), L('if (dist[u] + w < dist[v])')],
          `Cạnh (${u}, ${v}) trọng số ${w}: ${dist[u]} + ${w} = ${cand} ≥ dist[${v}] = ${fmt(dist[v])} nên không nới được, dist[${v}] giữ nguyên.${why}`,
          view(v),
          vars,
        );
        if (prev !== 'tree') rec.edges[edgeId] = prev === 'rejected' ? 'rejected' : 'muted';
      }
    }
    rec.nodes[u] = 'done';
    const left = pq.map((e) => `(${e.d}, ${e.u})`).join(', ');
    const stale = pq.filter((e) => e.d > dist[e.u]).map((e) => `(${e.d}, ${e.u})`);
    const staleText = stale.length > 0 ? ` Trong đó ${stale.join(', ')} đã lỗi thời vì đỉnh đó có dist nhỏ hơn.` : '';
    rec.snap(
      L('while (!pq.empty())'),
      pq.length > 0
        ? `Xét xong mọi cạnh của ${u}, đỉnh ${u} hoàn tất. priority_queue còn ${left}.${staleText}`
        : `Xét xong mọi cạnh của ${u}, đỉnh ${u} hoàn tất. priority_queue đã rỗng.`,
      view(),
      { u },
    );
  }
  const summary = ids.map((id) => `dist[${id}] = ${fmt(dist[id])}`).join(', ');
  rec.snap(L('while (!pq.empty())'), `priority_queue rỗng, thuật toán kết thúc. Khoảng cách ngắn nhất từ đỉnh ${s}: ${summary}. Các cạnh trên đường tốt nhất tạo thành cây đường đi ngắn nhất gốc ${s}.`, view(), {});
  return rec.steps;
}

const dijkstra: AlgorithmVisualization = {
  id: 'dijkstra',
  title: 'Dijkstra: đường đi ngắn nhất, trọng số dương',
  code,
  graph,
  legend: [
    { kind: 'node', state: 'active', label: 'Đỉnh u đang mở rộng' },
    { kind: 'node', state: 'frontier', label: 'Đã có dist tạm' },
    { kind: 'node', state: 'done', label: 'dist đã chốt' },
    { kind: 'edge', state: 'active', label: 'Cạnh đang nới (relax)' },
    { kind: 'edge', state: 'tree', label: 'Cạnh trên đường tốt nhất' },
    { kind: 'edge', state: 'rejected', label: 'Cạnh bị thay thế' },
  ],
  buildTrace,
};

export default dijkstra;
