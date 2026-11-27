import type { AlgorithmVisualization, StructureView, VizGraph } from '../types';
import {
  TraceRecorder,
  arrayView,
  buildAdjacency,
  itemsOf,
  lineFinder,
} from '../algorithms-shared/trace';

const code = `// Đồ thị vô hướng n đỉnh, danh sách kề adj
vector<int> adj[N];
bool visited[N];
vector<int> order; // thứ tự thăm

void dfs(int u) {
    visited[u] = true;
    order.push_back(u);
    for (int v : adj[u]) {
        if (visited[v]) continue;
        dfs(v);
    }
    // quay lui: u đã duyệt xong
}

int main() {
    // ... đọc đồ thị ...
    dfs(1);
}`;

const graph: VizGraph = {
  directed: false,
  nodes: [
    { id: '1', x: 14, y: 16 },
    { id: '2', x: 40, y: 12 },
    { id: '3', x: 14, y: 54 },
    { id: '4', x: 66, y: 12 },
    { id: '5', x: 46, y: 42 },
    { id: '6', x: 88, y: 34 },
    { id: '7', x: 70, y: 60 },
  ],
  edges: [
    { id: 'e12', from: '1', to: '2' },
    { id: 'e13', from: '1', to: '3' },
    { id: 'e24', from: '2', to: '4' },
    { id: 'e25', from: '2', to: '5' },
    { id: 'e35', from: '3', to: '5' },
    { id: 'e46', from: '4', to: '6' },
    { id: 'e57', from: '5', to: '7' },
    { id: 'e67', from: '6', to: '7' },
  ],
};

function buildTrace() {
  const L = lineFinder(code);
  const adj = buildAdjacency(graph);
  const ids = graph.nodes.map((n) => n.id);
  const rec = new TraceRecorder(graph);
  const visited: Record<string, boolean> = {};
  for (const id of ids) visited[id] = false;
  const stack: string[] = [];
  const order: string[] = [];

  const view = (mark?: string, top?: 'new' | 'active' | 'removed'): StructureView[] => [
    {
      kind: 'stack',
      title: 'Call stack (dfs)',
      items: itemsOf(
        stack.map((u) => `dfs(${u})`),
        top ? { [stack.length - 1]: top } : {},
      ),
    },
    arrayView('visited[]', ids, (id) => (visited[id] ? '1' : '0'), mark),
    { kind: 'list', title: 'order', items: itemsOf(order) },
  ];

  const dfs = (u: string, parent: string | null) => {
    stack.push(u);
    rec.nodes[u] = 'active';
    if (parent) rec.nodes[parent] = 'visited';
    rec.snap(L('void dfs(int u)'), parent
      ? `Từ đỉnh ${parent} gọi đệ quy dfs(${u}), lời gọi mới được đẩy lên call stack.`
      : `Vào dfs(${u}): bắt đầu duyệt từ đỉnh ${u}.`, view(undefined, 'new'), { u });
    visited[u] = true;
    rec.snap(L('visited[u] = true'), `Đánh dấu visited[${u}] = 1.`, view(u), { u });
    order.push(u);
    rec.snap(L('order.push_back(u)'), `Thêm ${u} vào thứ tự thăm, nay là ${order.join(', ')}.`, view(), { u });
    for (const { to: v, edgeId } of adj.get(u) ?? []) {
      const prev = rec.edges[edgeId];
      if (prev !== 'tree') rec.edges[edgeId] = 'active';
      rec.snap(L('for (int v : adj[u])'), `Xét đỉnh kề ${v} của ${u}.`, view(), { u, v });
      if (visited[v]) {
        rec.snap(L('if (visited[v]) continue'), `visited[${v}] = 1 nên đỉnh ${v} đã thăm, bỏ qua.`, view(v), { u, v });
        if (prev !== 'tree') rec.edges[edgeId] = 'muted';
        continue;
      }
      rec.edges[edgeId] = 'tree';
      rec.snap(L('dfs(v);'), `Đỉnh ${v} chưa thăm nên đi sâu xuống: gọi dfs(${v}).`, view(), { u, v });
      dfs(v, u);
      rec.nodes[u] = 'active';
      rec.snap(L('dfs(v);'), `Lời gọi dfs(${v}) kết thúc, quay lui về dfs(${u}). Xét tiếp các đỉnh kề còn lại của ${u}.`, view(), { u, v });
    }
    rec.nodes[u] = 'done';
    rec.snap(L('// quay lui'), `Đã xét hết đỉnh kề của ${u}. Lời gọi dfs(${u}) kết thúc và được lấy khỏi call stack.`, view(undefined, 'removed'), { u });
    stack.pop();
  };

  rec.snap(L('dfs(1);'), 'Hàm main gọi dfs(1).', view(), {});
  dfs('1', null);
  rec.snap(L('dfs(1);'), `DFS hoàn tất. Thứ tự thăm: ${order.join(', ')}.`, view(), {});
  return rec.steps;
}

const dfsViz: AlgorithmVisualization = {
  id: 'dfs',
  title: 'DFS: duyệt theo chiều sâu (đệ quy)',
  code,
  graph,
  legend: [
    { kind: 'node', state: 'active', label: 'Lời gọi đang chạy' },
    { kind: 'node', state: 'visited', label: 'Đang trên call stack' },
    { kind: 'node', state: 'done', label: 'Đã quay lui' },
    { kind: 'edge', state: 'active', label: 'Cạnh đang xét' },
    { kind: 'edge', state: 'tree', label: 'Cạnh cây DFS' },
  ],
  buildTrace,
};

export default dfsViz;
