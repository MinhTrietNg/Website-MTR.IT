import type { AlgorithmVisualization, VizGraph } from '../types';
import {
  INF_TEXT,
  TraceRecorder,
  arrayView,
  buildAdjacency,
  itemsOf,
  lineFinder,
} from '../algorithms-shared/trace';

const code = `// Đồ thị vô hướng n đỉnh, danh sách kề adj
vector<int> adj[N];
int dist[N];

void bfs(int s) {
    fill(dist, dist + n + 1, -1);
    queue<int> q;
    dist[s] = 0;
    q.push(s);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (dist[v] != -1) continue;
            dist[v] = dist[u] + 1;
            q.push(v);
        }
    }
}`;

const graph: VizGraph = {
  directed: false,
  nodes: [
    { id: '1', x: 12, y: 35 },
    { id: '2', x: 34, y: 14 },
    { id: '3', x: 34, y: 56 },
    { id: '4', x: 58, y: 10 },
    { id: '5', x: 58, y: 38 },
    { id: '6', x: 84, y: 22 },
    { id: '7', x: 82, y: 58 },
  ],
  edges: [
    { id: 'e12', from: '1', to: '2' },
    { id: 'e13', from: '1', to: '3' },
    { id: 'e24', from: '2', to: '4' },
    { id: 'e25', from: '2', to: '5' },
    { id: 'e35', from: '3', to: '5' },
    { id: 'e46', from: '4', to: '6' },
    { id: 'e56', from: '5', to: '6' },
    { id: 'e57', from: '5', to: '7' },
  ],
};

function buildTrace() {
  const L = lineFinder(code);
  const adj = buildAdjacency(graph);
  const ids = graph.nodes.map((n) => n.id);
  const rec = new TraceRecorder(graph);
  const dist: Record<string, number> = {};
  for (const id of ids) dist[id] = -1;
  const q: string[] = [];
  const s = '1';

  const view = (mark?: string, qMarks: Parameters<typeof itemsOf>[1] = {}) => [
    { kind: 'queue' as const, title: 'queue<int> q', items: itemsOf(q, qMarks) },
    arrayView('dist[]', ids, (id) => String(dist[id]), mark),
  ];
  const setBadge = (id: string) => {
    rec.badges[id] = `d=${dist[id]}`;
  };

  rec.snap(L('fill(dist'), `Gán dist[] = -1 cho mọi đỉnh: chưa đỉnh nào được thăm. Bắt đầu BFS từ đỉnh ${s}.`, view(), { s });
  dist[s] = 0;
  setBadge(s);
  rec.nodes[s] = 'frontier';
  rec.snap(L('dist[s] = 0'), `Khoảng cách từ ${s} tới chính nó là 0.`, view(s), { s });
  q.push(s);
  rec.snap(L('q.push(s)'), `Đẩy đỉnh nguồn ${s} vào cuối queue.`, view(undefined, { 0: 'new' }), { s });

  while (q.length > 0) {
    // Gộp while + front + pop: ảnh chụp ở bước này đã không còn u trong queue.
    const u = q[0];
    const before = `[${q.join(', ')}]`;
    q.shift();
    const after = q.length > 0 ? `queue còn [${q.join(', ')}]` : 'queue rỗng';
    rec.nodes[u] = 'active';
    rec.snap(
      [L('int u = q.front()'), L('q.pop()')],
      `Queue đang là ${before}: lấy đỉnh ${u} ở đầu (dist[${u}] = ${dist[u]}), ${after}. Xét các đỉnh kề của ${u}.`,
      view(),
      { u },
    );
    for (const { to: v, edgeId } of adj.get(u) ?? []) {
      const prev = rec.edges[edgeId];
      if (dist[v] !== -1) {
        if (prev !== 'tree') rec.edges[edgeId] = 'active';
        rec.snap(
          [L('for (int v : adj[u])'), L('if (dist[v] != -1) continue')],
          `Xét cạnh ${u} – ${v}: đỉnh ${v} đã có dist[${v}] = ${dist[v]}, bỏ qua.`,
          view(v),
          { u, v },
        );
        if (prev !== 'tree') rec.edges[edgeId] = 'muted';
        continue;
      }
      dist[v] = dist[u] + 1;
      setBadge(v);
      rec.edges[edgeId] = 'tree';
      rec.nodes[v] = 'frontier';
      q.push(v);
      rec.snap(
        [L('dist[v] = dist[u] + 1'), L('q.push(v)')],
        `Xét cạnh ${u} – ${v}: ${v} chưa thăm nên dist[${v}] = dist[${u}] + 1 = ${dist[v]}, đẩy ${v} vào cuối queue.`,
        view(v, { [q.length - 1]: 'new' }),
        { u, v },
      );
    }
    rec.nodes[u] = 'done';
    rec.snap(L('for (int v : adj[u])'), `Đã xét hết đỉnh kề của ${u}; ${u} xử lý xong.`, view(), { u });
  }
  rec.snap(L('while (!q.empty())'), `Queue rỗng, BFS kết thúc. dist[] là số cạnh ít nhất từ ${s} tới mỗi đỉnh${ids.some((id) => dist[id] === -1) ? ` (${INF_TEXT} nếu không tới được)` : ''}.`, view(), {});
  return rec.steps;
}

const bfs: AlgorithmVisualization = {
  id: 'bfs',
  title: 'BFS — duyệt theo chiều rộng',
  code,
  graph,
  legend: [
    { kind: 'node', state: 'active', label: 'Đang xử lý (u)' },
    { kind: 'node', state: 'frontier', label: 'Đang trong queue' },
    { kind: 'node', state: 'done', label: 'Đã xử lý xong' },
    { kind: 'edge', state: 'active', label: 'Cạnh đang xét' },
    { kind: 'edge', state: 'tree', label: 'Cạnh cây BFS' },
  ],
  buildTrace,
};

export default bfs;
