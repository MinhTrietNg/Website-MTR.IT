import type {
  AlgorithmVisualization,
  StructureView,
  TraceStep,
  VizGraph,
  VizInputValues,
  VizIntTuplesField,
} from '../types';
import type { VizTuplePart } from '../customInput';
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

/** Dữ liệu mẫu, ở dạng học sinh nhập: khớp với `graph` ở trên. */
const SAMPLE = {
  n: 7,
  edges: [
    [1, 2, 4], [1, 3, 1], [3, 2, 2], [2, 4, 5], [3, 4, 8],
    [2, 5, 10], [4, 5, 2], [4, 6, 3], [5, 7, 3], [6, 7, 6],
  ],
  s: 1,
};
const edgeId = (u: number, v: number): string => `e${u}${v}`;
/** Mô tả bước dài hơn mức này thì viết gọn lại (dữ liệu của em có thể làm hàng đợi rất dài). */
const DESC_ROOM = 240;

/** Đồ thị của dữ liệu đang chạy (chưa có toạ độ) và đỉnh nguồn. */
function dataOf(input?: VizInputValues) {
  const data = readGraphInput(input, SAMPLE, 3);
  return {
    data,
    plain: graphFromEdges(data.n, data.edges, { directed: false, weighted: true, edgeId }),
  };
}

function graphFor(input: VizInputValues): VizGraph {
  const { data, plain } = dataOf(input);
  // Đúng đồ thị mẫu thì giữ hình vẽ tay; khác thì xếp theo tầng tính từ s.
  return sameGraph(data, SAMPLE) ? graph : layoutGraph(plain, { root: String(data.s) });
}

function buildTrace(input?: VizInputValues) {
  const L = lineFinder(code);
  const { data, plain } = dataOf(input);
  const graph = plain;
  // Đếm lần lấy phần tử khỏi pq và lần xét cạnh; chỉ hỏi ở vài lần.
  let pops = 0;
  let relaxes = 0;
  const adj = buildAdjacency(graph);
  const ids = graph.nodes.map((n) => n.id);
  const rec = new TraceRecorder(graph);
  const dist: Record<string, number> = {};
  for (const id of ids) dist[id] = Infinity;
  const parentEdge: Record<string, string> = {};
  let pq: PqEntry[] = [];
  const s = String(data.s);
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
    // Câu hỏi lần lấy thứ 5 (lần 2 quá hiển nhiên vì pq hiện sắp sẵn).
    // Nhiễu là đỉnh nhãn nhỏ nhất, phần tử thứ hai
    pops++;
    const askPop = pops === 5;
    const pair = (e: PqEntry) => `(${e.d}, ${e.u})`;
    const byLabel = [...pq].sort((a, b) => Number(a.u) - Number(b.u))[0];
    const popWrong = [byLabel, pq[1], pq[pq.length - 1]]
      .filter((e): e is PqEntry => e !== undefined)
      .map(pair);
    const popPrompt = 'Cặp (dist, đỉnh) nào được lấy ra khỏi `priority_queue` tiếp theo?';
    const popExplain = `\`greater<>\` làm pq thành min-heap: luôn lấy cặp có dist nhỏ nhất (${d}), không phải đỉnh có nhãn nhỏ nhất hay cặp vừa đẩy vào.`;
    if (d > dist[u]) {
      rec.snap(popLines, `Phần tử lỗi thời: lấy (${d}, ${u}) nhỏ nhất ra khỏi priority_queue, nhưng d = ${d} > dist[${u}] = ${dist[u]}. Đỉnh ${u} đã được chốt bằng đường ngắn hơn, nên bỏ qua (continue). Không xóa được phần tử cũ khi nới nên cặp này vẫn nằm lại trong hàng đợi.`, view(u, { entry: top, state: 'removed' }), { d: String(d), u });
      if (askPop) attachPredict(rec.steps, popPrompt, pair(top), popWrong, pops % 3, popExplain);
      pq.shift();
      continue;
    }
    rec.snap(popLines.slice(0, 2), `Lấy (${d}, ${u}) nhỏ nhất ra khỏi priority_queue.`, view(undefined, { entry: top, state: 'removed' }), { d: String(d), u });
    if (askPop) attachPredict(rec.steps, popPrompt, pair(top), popWrong, pops % 3, popExplain);
    pq.shift();
    rec.nodes[u] = 'active';
    rec.snap(popLines[2], `d = dist[${u}] = ${d}, phần tử còn hợp lệ. Khoảng cách tới ${u} đã chốt, vì mọi phần tử còn lại trong hàng đợi đều ≥ ${d} và trọng số dương. Xét các cạnh ra khỏi ${u}.`, view(u), { d: String(d), u });
    for (const { to: v, edgeId, weight: w } of adj.get(u) ?? []) {
      const prev = rec.edges[edgeId];
      const vars = { d: String(d), u, v, w: String(w) };
      const cand = dist[u] + w;
      // Câu hỏi ở lần xét cạnh thứ 3, 6, 9 tới đỉnh CHƯA chốt: dist[v] sau bước
      // này bằng mấy? Bỏ qua đỉnh đã chốt vì đáp án luôn là "giữ nguyên".
      const settled = rec.nodes[v] === 'done';
      if (!settled) relaxes++;
      const askRelax = !settled && relaxes % 3 === 0 && relaxes <= 9;
      const oldDist = dist[v];
      const relaxQ = () => {
        if (!askRelax) return;
        const ok = cand < oldDist;
        attachPredict(
          rec.steps,
          `Xét cạnh (${u}, ${v}) trọng số ${w}. Sau bước này \`dist[${v}]\` bằng bao nhiêu?`,
          fmt(Math.min(oldDist, cand)),
          [String(w), fmt(oldDist), String(cand), String(cand + 1)],
          relaxes / 3,
          ok
            ? `\`dist[${u}] + w\` = ${dist[u]} + ${w} = ${cand} nhỏ hơn ${fmt(oldDist)} nên nới được; cần cộng dist[${u}], không chỉ lấy trọng số cạnh.`
            : `${dist[u]} + ${w} = ${cand} không nhỏ hơn dist[${v}] = ${fmt(oldDist)}, nên điều kiện \`if\` sai và dist[${v}] giữ nguyên.`,
        );
      };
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
        relaxQ();
      } else {
        if (prev !== 'tree') rec.edges[edgeId] = 'active';
        const why = rec.nodes[v] === 'done' ? ` Đỉnh ${v} đã chốt từ trước.` : '';
        rec.snap(
          [L('for (auto [v, w] : adj[u])'), L('if (dist[u] + w < dist[v])')],
          `Cạnh (${u}, ${v}) trọng số ${w}: ${dist[u]} + ${w} = ${cand} ≥ dist[${v}] = ${fmt(dist[v])} nên không nới được, dist[${v}] giữ nguyên.${why}`,
          view(v),
          vars,
        );
        relaxQ();
        if (prev !== 'tree') rec.edges[edgeId] = prev === 'rejected' ? 'rejected' : 'muted';
      }
    }
    rec.nodes[u] = 'done';
    const left = pq.map((e) => `(${e.d}, ${e.u})`).join(', ');
    const stale = pq.filter((e) => e.d > dist[e.u]).map((e) => `(${e.d}, ${e.u})`);
    const staleText = stale.length > 0 ? ` Trong đó ${stale.join(', ')} đã lỗi thời vì đỉnh đó có dist nhỏ hơn.` : '';
    const full = `Xét xong mọi cạnh của ${u}, đỉnh ${u} hoàn tất. priority_queue còn ${left}.${staleText}`;
    const brief =
      `Xét xong mọi cạnh của ${u}, đỉnh ${u} hoàn tất. priority_queue còn ${pq.length} cặp` +
      `${stale.length > 0 ? `, trong đó ${stale.length} cặp đã lỗi thời vì đỉnh đó có dist nhỏ hơn` : ''}.`;
    rec.snap(
      L('while (!pq.empty())'),
      pq.length > 0
        ? [...full].length <= DESC_ROOM
          ? full
          : brief
        : `Xét xong mọi cạnh của ${u}, đỉnh ${u} hoàn tất. priority_queue đã rỗng.`,
      view(),
      { u },
    );
  }
  const summary = ids.map((id) => `dist[${id}] = ${fmt(dist[id])}`).join(', ');
  rec.snap(L('while (!pq.empty())'), `priority_queue rỗng, thuật toán kết thúc. Khoảng cách ngắn nhất từ đỉnh ${s}: ${summary}. Các cạnh trên đường tốt nhất tạo thành cây đường đi ngắn nhất gốc ${s}.`, view(), {});
  return rec.steps;
}

/** Trọng số nhỏ nhất Dijkstra nhận: cạnh âm làm thuật toán sai. */
const MIN_WEIGHT = 0;

/**
 * Ô danh sách cạnh. Ô đọc được cả số âm để lỗi cạnh âm được báo bằng lý do của
 * Dijkstra (trong check), còn lỗi "nằm ngoài khoảng" chỉ mang lý do về nhãn trên
 * hình và ghi đúng khoảng mô phỏng nhận (`validMin`), không ghi khoảng đọc được.
 */
const edgeField = ((): VizIntTuplesField => {
  const f = edgeListField({
    sample: SAMPLE.edges,
    weight: {
      min: -99,
      max: 99,
      atLeast: MIN_WEIGHT,
      why: 'vì nhãn trọng số trên hình chỉ vừa hai chữ số',
    },
  });
  const parts: VizTuplePart[] = (f.parts ?? []).map((p) =>
    p.name === 'w' ? { ...p, validMin: MIN_WEIGHT } : p,
  );
  return { ...f, parts };
})();

const dijkstra: AlgorithmVisualization = {
  id: 'dijkstra',
  title: 'Dijkstra: đường đi ngắn nhất, trọng số dương',
  code,
  graph,
  graphFor,
  input: {
    fields: [
      nodeCountField(SAMPLE.n, true),
      edgeField,
      sourceField(SAMPLE.s, 'Đỉnh nguồn s'),
    ],
    check: (v) =>
      graphIssues(v, {
        directed: false,
        weighted: true,
        minWeight: {
          value: MIN_WEIGHT,
          why:
            'Dijkstra chốt dist của một đỉnh ngay khi lấy nó khỏi hàng đợi; có cạnh âm thì một đường đi ' +
            'qua đỉnh chốt sau vẫn có thể ngắn hơn và kết quả sai. Đồ thị có cạnh âm thì dùng Bellman-Ford',
        },
      }),
  },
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
