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
  edges: [[1, 2], [1, 3], [2, 4], [2, 5], [3, 5], [4, 6], [5, 7], [6, 7]],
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
  // Đúng đồ thị mẫu thì giữ hình vẽ tay; khác thì xếp theo tầng tính từ s.
  return sameGraph(data, SAMPLE) ? graph : layoutGraph(plain, { root: String(data.s) });
}

/** Hàm main gọi dfs từ đỉnh xuất phát của em; số dòng giữ nguyên. */
function codeFor(input: VizInputValues): string {
  return code.replace('    dfs(1);', `    dfs(${dataOf(input).data.s});`);
}

function buildTrace(input?: VizInputValues) {
  const L = lineFinder(code);
  const { data, plain } = dataOf(input);
  const graph = plain;
  const s = String(data.s);
  // Bước "quyết định" có hai loại (bỏ qua / gọi đệ quy). Bỏ lần đầu tiên, sau đó
  // hỏi xen kẽ hai loại, mỗi loại tối đa 2 câu, để đáp án không lặp một kiểu.
  let decisions = 0;
  let asked = 0;
  let lastKind: 'skip' | 'call' | undefined;
  const askedOf = { skip: 0, call: 0 };
  const askDecision = (u: string, v: string) => {
    decisions++;
    const skip = visited[v];
    const kind = skip ? 'skip' : 'call';
    if (decisions === 1 || kind === lastKind || askedOf[kind] >= 2) return;
    const nth = askedOf[kind];
    const skipText = `Bỏ qua ${v} (\`continue\`)`;
    const callText = `Gọi \`dfs(${v})\``;
    const backText = `Quay lui khỏi \`dfs(${u})\``;
    if (nth === 1 && skip) {
      // Cùng bước bỏ qua, hỏi khía cạnh khác: cạnh này có vào cây DFS không.
      attachPredict(
        rec.steps,
        `visited[${v}] đã bằng 1 khi \`dfs(${u})\` xét cạnh (${u}, ${v}). Cạnh này có trở thành cạnh cây DFS không?`,
        `Không: ${v} đã thăm nên cạnh bị bỏ qua, không là cạnh cây`,
        [
          `Có: mọi cạnh đã xét đều thành cạnh cây DFS`,
          `Có: cạnh nối tới đỉnh đã thăm được thêm vào cây`,
        ],
        asked % 3,
        `Cạnh cây chỉ sinh ra khi gọi \`dfs(${v})\` cho đỉnh chưa thăm. Ở đây \`continue\` chạy nên không có lời gọi nào, cạnh (${u}, ${v}) không vào cây.`,
      );
    } else if (nth === 1) {
      // Cùng bước gọi đệ quy, hỏi khía cạnh khác: cả call stack sau lời gọi.
      const show = (xs: string[]) => xs.map((x) => `dfs(${x})`).join(', ');
      attachPredict(
        rec.steps,
        `\`dfs(${u})\` sắp gọi \`dfs(${v})\`. Ngay sau lời gọi, call stack (từ đáy lên đỉnh) gồm những lời gọi nào?`,
        show([...stack, v]),
        [show([...stack.slice(0, -1), v]), show([u, v]), show([v])],
        asked % 3,
        `Chưa lời gọi nào trước đó kết thúc, nên ${show(stack)} vẫn nằm trong call stack; \`dfs(${v})\` được đẩy lên đỉnh, \`dfs(${u})\` ngay dưới và chờ nó kết thúc.`,
      );
    } else {
      attachPredict(
        rec.steps,
        `\`dfs(${u})\` đang xét đỉnh kề ${v}. Bước kế tiếp là gì?`,
        skip ? skipText : callText,
        [skip ? callText : skipText, backText],
        asked % 3,
        skip
          ? `visited[${v}] đã bằng 1 từ trước, nên lệnh \`continue\` bỏ qua ${v} và xét đỉnh kề kế.`
          : `visited[${v}] = 0 nên DFS đi sâu ngay xuống ${v}, chưa xét các đỉnh kề còn lại của ${u}.`,
      );
    }
    if (rec.steps[rec.steps.length - 1].predict) {
      asked++;
      askedOf[kind]++;
      lastKind = kind;
    }
  };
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
        askDecision(u, v);
        if (prev !== 'tree') rec.edges[edgeId] = 'muted';
        continue;
      }
      rec.edges[edgeId] = 'tree';
      rec.snap(L('dfs(v);'), `Đỉnh ${v} chưa thăm nên đi sâu xuống: gọi dfs(${v}).`, view(), { u, v });
      askDecision(u, v);
      dfs(v, u);
      rec.nodes[u] = 'active';
      rec.snap(L('dfs(v);'), `Lời gọi dfs(${v}) kết thúc, quay lui về dfs(${u}). Xét tiếp các đỉnh kề còn lại của ${u}.`, view(), { u, v });
    }
    rec.nodes[u] = 'done';
    rec.snap(L('// quay lui'), `Đã xét hết đỉnh kề của ${u}. Lời gọi dfs(${u}) kết thúc và được lấy khỏi call stack.`, view(undefined, 'removed'), { u });
    stack.pop();
  };

  rec.snap(L('dfs(1);'), `Hàm main gọi dfs(${s}).`, view(), {});
  dfs(s, null);
  const lost = ids.filter((id) => !visited[id]);
  const lostText = lost.length > 0 ? ` Đỉnh ${lost.join(', ')} không nối tới ${s} nên không được thăm.` : '';
  rec.snap(L('dfs(1);'), `DFS hoàn tất. Thứ tự thăm: ${order.join(', ')}.${lostText}`, view(), {});
  return rec.steps;
}

const dfsViz: AlgorithmVisualization = {
  id: 'dfs',
  title: 'DFS: duyệt theo chiều sâu (đệ quy)',
  code,
  graph,
  graphFor,
  codeFor,
  input: {
    fields: [nodeCountField(SAMPLE.n), edgeListField({ sample: SAMPLE.edges }), sourceField(SAMPLE.s)],
    check: (v) => graphIssues(v, { directed: false }),
  },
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
