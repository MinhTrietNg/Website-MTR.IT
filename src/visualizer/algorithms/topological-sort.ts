import type {
  AlgorithmVisualization,
  StructureView,
  TraceStep,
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
import {
  TraceRecorder,
  arrayView,
  buildAdjacency,
  itemsOf,
  lineFinder,
} from '../algorithms-shared/trace';

const code = `// Thuật toán Kahn trên DAG: adj[u] chứa v nếu có cung u -> v
vector<int> adj[N];
int indeg[N];

vector<int> topoSort() {
    for (int u = 1; u <= n; u++)
        for (int v : adj[u]) indeg[v]++;
    queue<int> q;
    for (int u = 1; u <= n; u++)
        if (indeg[u] == 0) q.push(u);
    vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u]) {
            indeg[v]--;
            if (indeg[v] == 0) q.push(v);
        }
    }
    // order.size() < n nghĩa là đồ thị có chu trình
    return order;
}`;

const graph: VizGraph = {
  directed: true,
  nodes: [
    { id: '1', x: 10, y: 14 },
    { id: '2', x: 10, y: 56 },
    { id: '3', x: 36, y: 30 },
    { id: '4', x: 40, y: 62 },
    { id: '5', x: 64, y: 12 },
    { id: '6', x: 66, y: 46 },
    { id: '7', x: 90, y: 30 },
  ],
  edges: [
    { id: 'e13', from: '1', to: '3' },
    { id: 'e15', from: '1', to: '5' },
    { id: 'e23', from: '2', to: '3' },
    { id: 'e24', from: '2', to: '4' },
    { id: 'e36', from: '3', to: '6' },
    { id: 'e35', from: '3', to: '5' },
    { id: 'e46', from: '4', to: '6' },
    { id: 'e57', from: '5', to: '7' },
    { id: 'e67', from: '6', to: '7' },
  ],
};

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
  edges: [[1, 3], [1, 5], [2, 3], [2, 4], [3, 6], [3, 5], [4, 6], [5, 7], [6, 7]],
};
const edgeId = (u: number, v: number): string => `e${u}${v}`;

/** Đồ thị của dữ liệu đang chạy (chưa có toạ độ). */
function dataOf(input?: VizInputValues) {
  const data = readGraphInput(input, SAMPLE, 2);
  return { data, plain: graphFromEdges(data.n, data.edges, { directed: true, edgeId }) };
}

function graphFor(input: VizInputValues): VizGraph {
  const { data, plain } = dataOf(input);
  // Đúng đồ thị mẫu thì giữ hình vẽ tay; DAG thì xếp theo tầng, có chu trình thì xếp vòng.
  return sameGraph(data, SAMPLE) ? graph : layoutGraph(plain);
}

function buildTrace(input?: VizInputValues) {
  const L = lineFinder(code);
  const graph = dataOf(input).plain;
  const adj = buildAdjacency(graph);
  const ids = graph.nodes.map((n) => n.id);
  const rec = new TraceRecorder(graph);
  const indeg: Record<string, number> = {};
  for (const id of ids) indeg[id] = 0;
  const q: string[] = [];
  const order: string[] = [];

  const view = (mark?: string, qMarks: Parameters<typeof itemsOf>[1] = {}): StructureView[] => [
    arrayView('indeg[]', ids, (id) => String(indeg[id]), mark),
    { kind: 'queue', title: 'queue<int> q', items: itemsOf(q, qMarks) },
    { kind: 'list', title: 'order', items: itemsOf(order, order.length ? { [order.length - 1]: 'new' } : {}) },
  ];
  const setBadge = (id: string) => {
    rec.badges[id] = `in=${indeg[id]}`;
  };

  for (const u of ids) {
    for (const { to: v } of adj.get(u) ?? []) indeg[v]++;
  }
  for (const id of ids) setBadge(id);
  rec.snap(L('indeg[v]++'), `Đếm bậc vào, với indeg[v] là số cung đi vào v. ${ids.some((id) => indeg[id] === 0) ? `Các đỉnh có bậc vào 0 là ${ids.filter((id) => indeg[id] === 0).join(', ')}.` : 'Không đỉnh nào có bậc vào 0, nên không có đỉnh nào để bắt đầu.'}`, view(), {});

  for (const u of ids) {
    if (indeg[u] === 0) {
      q.push(u);
      rec.nodes[u] = 'frontier';
      rec.snap(L('if (indeg[u] == 0) q.push(u)'), `indeg[${u}] = 0 nên không có đỉnh nào phải đứng trước ${u}. Đẩy ${u} vào queue.`, view(u, { [q.length - 1]: 'new' }), { u });
    }
  }

  // Đếm lần lấy khỏi queue và lần kiểm tra indeg; chỉ hỏi ở vài lần.
  let pops = 0;
  let checks = 0;
  while (q.length > 0) {
    const u = q[0];
    rec.nodes[u] = 'active';
    rec.snap(L('int u = q.front(); q.pop();'), `Lấy đỉnh ${u} ra khỏi queue.`, view(undefined, { 0: 'removed' }), { u });
    pops++;
    const outs = (adj.get(u) ?? []).map((e) => e.to);
    if (pops === 2 && outs.length > 0) {
      // Cùng bước lấy ra, hỏi khía cạnh khác: những đỉnh nào bị giảm indeg.
      const lowered = `indeg của ${outs.join(', ')} giảm 1`;
      attachPredict(
        rec.steps,
        `Vừa lấy đỉnh ${u} ra khỏi \`queue\` và xếp vào order. Vòng \`for\` kế tiếp làm gì với các cung đi ra từ ${u}?`,
        lowered,
        [`indeg[${u}] giảm 1`, `indeg của mọi đỉnh còn lại giảm 1`, `indeg của ${outs.join(', ')} tăng 1`],
        1,
        `Bỏ đỉnh ${u} nghĩa là bỏ mọi cung ${u} → v: chỉ indeg của các đỉnh kề ${outs.join(', ')} giảm 1.`,
      );
    } else if (pops === 2 || pops === 4) {
      const byLabel = [...q].sort((a, b) => Number(a) - Number(b))[0];
      const notQueued = ids.find((id) => !q.includes(id) && !order.includes(id));
      attachPredict(
        rec.steps,
        `\`queue\` đang là [${q.join(', ')}]. Đỉnh nào được lấy ra tiếp theo?`,
        u,
        [byLabel, q[q.length - 1], notQueued ?? ''].filter((x) => x !== ''),
        pops === 2 ? 1 : 2,
        '`queue` là FIFO: lấy đỉnh ở đầu hàng (vào sớm nhất), không phải đỉnh có nhãn nhỏ nhất hay đỉnh vừa được đẩy vào.',
      );
    }
    q.shift();
    order.push(u);
    rec.snap(L('order.push_back(u)'), `Thêm ${u} vào thứ tự topo, giờ là ${order.join(', ')}.`, view(), { u });
    for (const { to: v, edgeId } of adj.get(u) ?? []) {
      rec.edges[edgeId] = 'active';
      indeg[v]--;
      setBadge(v);
      rec.snap(L('indeg[v]--'), `Bỏ cung ${u} → ${v}: indeg[${v}] giảm còn ${indeg[v]}.`, view(v), { u, v });
      // Câu hỏi ở lần kiểm tra thứ 3 và 6: v có vào queue không?
      checks++;
      const askCheck = checks === 3 || checks === 6;
      const pushText = `Đẩy ${v} vào \`queue\``;
      const waitText = `${v} chưa vào \`queue\`, còn phải chờ`;
      const checkPrompt = `\`indeg[${v}]\` vừa giảm còn ${indeg[v]}. Bước kế tiếp là gì?`;
      if (indeg[v] === 0) {
        q.push(v);
        rec.nodes[v] = 'frontier';
        rec.snap(L('if (indeg[v] == 0) q.push(v)'), `indeg[${v}] = 0 nên mọi đỉnh phải đứng trước ${v} đã được xếp. Đẩy ${v} vào queue.`, view(v, { [q.length - 1]: 'new' }), { u, v });
        if (askCheck) {
          attachPredict(rec.steps, checkPrompt, pushText, [waitText, `Đẩy ${u} vào \`queue\``], checks === 3 ? 0 : 1, `indeg[${v}] = 0 nghĩa là mọi đỉnh phải đứng trước ${v} đã nằm trong order, nên ${v} sẵn sàng.`);
        }
      } else {
        rec.snap(L('if (indeg[v] == 0) q.push(v)'), `indeg[${v}] = ${indeg[v]} > 0 nên đỉnh ${v} còn phải chờ đỉnh khác.`, view(v), { u, v });
        if (askCheck) {
          attachPredict(rec.steps, checkPrompt, waitText, [pushText, `Đẩy ${u} vào \`queue\``], checks === 3 ? 0 : 1, `indeg[${v}] = ${indeg[v]} > 0: vẫn còn ${indeg[v]} cung chưa xử lý đi vào ${v}, nên chưa được xếp ${v}.`);
        }
      }
      rec.edges[edgeId] = 'tree';
    }
    rec.nodes[u] = 'done';
    rec.snap(L('while (!q.empty())'), `Xong đỉnh ${u}. Queue hiện có ${q.length} phần tử.`, view(), {});
  }
  if (order.length === ids.length) {
    rec.snap(L('return order'), `Queue rỗng. Thứ tự topo là ${order.join(', ')}, có đủ ${order.length}/${ids.length} đỉnh nên đồ thị không có chu trình.`, view(), {});
  } else {
    // Đồ thị của em có chu trình: các đỉnh trên chu trình (và sau nó) không bao giờ về bậc vào 0.
    const stuck = ids.filter((id) => !order.includes(id));
    for (const id of stuck) rec.nodes[id] = 'muted';
    const got = order.length > 0 ? `order chỉ có ${order.length}/${ids.length} đỉnh (${order.join(', ')})` : `order rỗng (0/${ids.length} đỉnh)`;
    rec.snap(L('// order.size() < n'), `Queue rỗng nhưng ${got}. Đỉnh ${stuck.join(', ')} còn bậc vào > 0 vì nằm trên một chu trình hoặc đứng sau chu trình. Đồ thị có chu trình nên không có thứ tự topo.`, view(), {});
  }
  return rec.steps;
}

const topologicalSort: AlgorithmVisualization = {
  id: 'topological-sort',
  title: 'Sắp xếp topo: thuật toán Kahn',
  code,
  graph,
  graphFor,
  input: {
    fields: [nodeCountField(SAMPLE.n), edgeListField({ sample: SAMPLE.edges, directed: true })],
    check: (v) =>
      graphIssues(v, {
        directed: true,
        source: false,
        loopWhy:
          'Hình vẽ không thể hiện được khuyên. Khuyên cũng là một chu trình; muốn xem thuật toán báo chu trình thì nhập chu trình đi qua ít nhất hai đỉnh, ví dụ hai cung 1 2 và 2 1',
      }),
  },
  legend: [
    { kind: 'node', state: 'active', label: 'Đỉnh vừa lấy ra' },
    { kind: 'node', state: 'frontier', label: 'Bậc vào 0, trong queue' },
    { kind: 'node', state: 'done', label: 'Đã xếp vào order' },
    { kind: 'edge', state: 'active', label: 'Cung đang bỏ' },
    { kind: 'edge', state: 'tree', label: 'Cung đã xử lý' },
  ],
  buildTrace,
};

export default topologicalSort;
