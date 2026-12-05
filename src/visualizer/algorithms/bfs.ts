import type {
  AlgorithmVisualization,
  StepPrediction,
  VizGraph,
  VizInputValues,
} from '../types';
import { buildPrediction } from '../predict';
import {
  edgeListField,
  graphIssues,
  nodeCountField,
  readGraphInput,
  sameGraph,
  sourceField,
} from '../algorithms-shared/graphInput';
import { graphFromEdges, layoutGraph } from '../algorithms-shared/layout';
import {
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

/** Dữ liệu mẫu, ở dạng học sinh nhập: khớp với `graph` ở trên. */
const SAMPLE = {
  n: 7,
  edges: [[1, 2], [1, 3], [2, 4], [2, 5], [3, 5], [4, 6], [5, 6], [5, 7]],
  s: 1,
};
const edgeId = (u: number, v: number): string => `e${u}${v}`;

/** Đồ thị của dữ liệu đang chạy (chưa có toạ độ) và đỉnh xuất phát. */
function dataOf(input?: VizInputValues) {
  const data = readGraphInput(input, SAMPLE, 2);
  return { data, plain: graphFromEdges(data.n, data.edges, { directed: false, edgeId }) };
}

function graphFor(input: VizInputValues): VizGraph {
  const { data, plain } = dataOf(input);
  // Đúng đồ thị mẫu thì giữ hình vẽ tay; khác thì xếp theo tầng BFS từ s.
  return sameGraph(data, SAMPLE) ? graph : layoutGraph(plain, { root: String(data.s) });
}

function buildTrace(input?: VizInputValues) {
  const L = lineFinder(code);
  const { data, plain } = dataOf(input);
  const graph = plain;
  const adj = buildAdjacency(graph);
  const ids = graph.nodes.map((n) => n.id);
  const rec = new TraceRecorder(graph);
  const dist: Record<string, number> = {};
  for (const id of ids) dist[id] = -1;
  const q: string[] = [];
  const s = String(data.s);

  const view = (mark?: string, qMarks: Parameters<typeof itemsOf>[1] = {}) => [
    { kind: 'queue' as const, title: 'queue<int> q', items: itemsOf(q, qMarks) },
    arrayView('dist[]', ids, (id) => String(dist[id]), mark),
  ];
  const setBadge = (id: string) => {
    rec.badges[id] = `d=${dist[id]}`;
  };
  // Câu hỏi đoán trước gắn vào bước vừa chụp (hỏi trước khi bước đó hiện ra).
  let asked = 0;
  const askOnLast = (p: StepPrediction | undefined) => {
    const st = rec.steps[rec.steps.length - 1];
    if (!p || !st) return;
    st.predict = p;
    asked++;
  };
  let pops = 0;
  const distAsked = new Set<number>();
  let prevU: string | undefined;

  rec.snap(L('fill(dist'), `Gán dist[v] = -1 cho mọi đỉnh v, nghĩa là chưa đỉnh nào được thăm. Bắt đầu BFS từ đỉnh ${s}.`, view(), { s });
  dist[s] = 0;
  setBadge(s);
  rec.nodes[s] = 'frontier';
  rec.snap(L('dist[s] = 0'), `Khoảng cách từ ${s} tới chính nó là 0.`, view(s), { s });
  q.push(s);
  rec.snap(L('q.push(s)'), `Đẩy đỉnh xuất phát ${s} vào cuối hàng đợi.`, view(undefined, { 0: 'new' }), { s });

  while (q.length > 0) {
    // Gộp while + front + pop: ảnh chụp ở bước này đã không còn u trong queue.
    const u = q[0];
    const before = `[${q.join(', ')}]`;
    q.shift();
    const after = q.length > 0 ? `hàng đợi còn [${q.join(', ')}]` : 'hàng đợi rỗng';
    rec.nodes[u] = 'active';
    const qBefore = [u, ...q];
    rec.snap(
      [L('int u = q.front()'), L('q.pop()')],
      `Hàng đợi đang là ${before}. Lấy đỉnh ${u} ở đầu hàng đợi ra (dist[${u}] = ${dist[u]}), ${after}. Xét các đỉnh kề của ${u}.`,
      view(),
      { u },
    );
    pops++;
    // Hỏi ở lần lấy ra thứ 2 và 3 (lần đầu hàng đợi chỉ có một đỉnh).
    if (pops === 3) {
      // Cùng bước lấy ra, hỏi khía cạnh khác: hàng đợi còn lại gì sau `q.pop()`.
      const rest = `[${q.join(', ')}]`;
      askOnLast(
        buildPrediction(
          `Hàng đợi đang là [${qBefore.join(', ')}]. Sau \`q.pop()\`, hàng đợi còn lại gì?`,
          rest,
          [`[${qBefore.join(', ')}]`, `[${qBefore.slice(0, -1).join(', ')}]`, '[]'],
          asked + 1,
          `\`q.pop()\` bỏ phần tử ở đầu hàng đợi (${u}), các đỉnh phía sau giữ nguyên thứ tự.`,
        ),
      );
    } else if (pops === 2) {
      const wrong = [qBefore[qBefore.length - 1], qBefore[1], prevU].filter(
        (x): x is string => x !== undefined,
      );
      askOnLast(
        buildPrediction(
          `Hàng đợi đang là [${qBefore.join(', ')}]. Đỉnh nào được lấy ra kế tiếp?`,
          u,
          wrong,
          asked + 1,
          `\`queue\` vào trước ra trước: lấy đỉnh ở đầu hàng đợi [${qBefore.join(', ')}] là ${u}, không phải đỉnh vừa đẩy vào cuối.`,
        ),
      );
    }
    prevU = u;
    for (const { to: v, edgeId } of adj.get(u) ?? []) {
      const prev = rec.edges[edgeId];
      if (dist[v] !== -1) {
        if (prev !== 'tree') rec.edges[edgeId] = 'active';
        rec.snap(
          [L('for (int v : adj[u])'), L('if (dist[v] != -1) continue')],
          `Xét cạnh (${u}, ${v}): đỉnh ${v} đã có dist[${v}] = ${dist[v]} nên bỏ qua.`,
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
        `Xét cạnh (${u}, ${v}): đỉnh ${v} chưa thăm nên dist[${v}] = dist[${u}] + 1 = ${dist[v]}. Đẩy ${v} vào cuối hàng đợi.`,
        view(v, { [q.length - 1]: 'new' }),
        { u, v },
      );
      // Hỏi dist của đỉnh mới đầu tiên ở tầng 2 và ở tầng 3 (đáp án khác nhau).
      if ((dist[u] === 1 || dist[u] === 2) && !distAsked.has(dist[u])) {
        distAsked.add(dist[u]);
        askOnLast(
          dist[u] === 1
            ? buildPrediction(
                `Xét cạnh (${u}, ${v}), đỉnh ${v} chưa thăm. \`dist[${v}]\` sẽ bằng mấy?`,
                String(dist[v]),
                [String(dist[u]), String(dist[v] + 1), String(Number(u))],
                asked + 2,
              )
            : buildPrediction(
                `Xét cạnh (${u}, ${v}), đỉnh ${v} chưa thăm nên được đẩy vào \`queue\`. Sau bước này, \`q.front()\` lần kế tiếp lấy ra đỉnh nào?`,
                q[0],
                [v, u, ids.find((id) => id !== v && id !== u && q.indexOf(id) < 0) ?? u],
                asked + 2,
                `\`q.push(v)\` thêm ${v} vào cuối hàng đợi; \`q.front()\` luôn lấy đỉnh đứng đầu, là ${q[0]}, đỉnh đã vào hàng đợi sớm nhất.`,
              ),
        );
      }
    }
    rec.nodes[u] = 'done';
    rec.snap(L('for (int v : adj[u])'), `Đã xét hết đỉnh kề của ${u}, đỉnh ${u} xử lý xong.`, view(), { u });
  }
  rec.snap(L('while (!q.empty())'), `Queue rỗng, BFS kết thúc. dist[v] là số cạnh ít nhất trên đường đi từ ${s} tới v${ids.some((id) => dist[id] === -1) ? `; đỉnh ${ids.filter((id) => dist[id] === -1).join(', ')} giữ dist = -1 vì không tới được từ ${s}` : ''}.`, view(), {});
  return rec.steps;
}

const bfs: AlgorithmVisualization = {
  id: 'bfs',
  title: 'BFS: duyệt theo chiều rộng',
  code,
  graph,
  graphFor,
  input: {
    fields: [nodeCountField(SAMPLE.n), edgeListField({ sample: SAMPLE.edges }), sourceField(SAMPLE.s)],
    check: (v) => graphIssues(v, { directed: false }),
  },
  legend: [
    { kind: 'node', state: 'active', label: 'Đang xử lý (u)' },
    { kind: 'node', state: 'frontier', label: 'Đang trong hàng đợi' },
    { kind: 'node', state: 'done', label: 'Đã xử lý xong' },
    { kind: 'edge', state: 'active', label: 'Cạnh đang xét' },
    { kind: 'edge', state: 'tree', label: 'Cạnh cây BFS' },
  ],
  buildTrace,
};

export default bfs;
