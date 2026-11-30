import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  StructureView,
  TraceStep,
  VizEdge,
} from '../types';

const code = [
  'const int LOG = 3;',
  'vector<int> adj[N];',
  'int depth[N], up[N][LOG];',
  '',
  'void dfs(int u, int p) {',
  '    up[u][0] = p;',
  '    for (int v : adj[u]) {',
  '        if (v == p) continue;',
  '        depth[v] = depth[u] + 1;',
  '        dfs(v, u);',
  '    }',
  '}',
  '',
  'void build(int n) {',
  '    for (int k = 1; k < LOG; k++)',
  '        for (int v = 1; v <= n; v++)',
  '            up[v][k] = up[up[v][k - 1]][k - 1];',
  '}',
  '',
  'int lca(int u, int v) {',
  '    if (depth[u] < depth[v]) swap(u, v);',
  '    int diff = depth[u] - depth[v];',
  '    for (int k = 0; k < LOG; k++)',
  '        if (diff >> k & 1) u = up[u][k];',
  '    if (u == v) return u;',
  '    for (int k = LOG - 1; k >= 0; k--)',
  '        if (up[u][k] != up[v][k]) {',
  '            u = up[u][k];',
  '            v = up[v][k];',
  '        }',
  '    return up[u][0];',
  '}',
  '',
  '// main: dfs(1, 1); build(n); lca(9, 8); lca(7, 2);',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const i = lines.findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(needle);
  return i + 1;
};

const N = 9;
const LOG = 3;
// Cạnh cha -> con của cây gốc 1.
const RAW: [number, number][] = [
  [1, 2], [1, 3], [2, 4], [2, 5], [4, 6], [4, 7], [5, 8], [6, 9],
];
const edges: VizEdge[] = RAW.map(([u, v]) => ({ id: `${u}-${v}`, from: String(u), to: String(v) }));
const QUERIES: [number, number][] = [
  [9, 8],
  [7, 2],
];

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

function buildTrace(): TraceStep[] {
  const steps: TraceStep[] = [];
  // Đánh dấu sự kiện đã hỏi để chọn điểm dừng "đoán bước kế".
  let askedBuild = false;
  let askedLift = false;
  let askedSame = false;
  let askedDiff = false;
  const adj: number[][] = Array.from({ length: N + 1 }, () => []);
  const parentOf = Array<number>(N + 1).fill(0);
  for (const [u, v] of RAW) {
    adj[u].push(v);
    adj[v].push(u);
    parentOf[v] = u;
  }
  for (const a of adj) a.sort((x, y) => x - y);
  const depth = Array<number>(N + 1).fill(0);
  const up: number[][] = Array.from({ length: N + 1 }, () => Array<number>(LOG).fill(0));
  let nodeSt: Record<string, NodeState> = {};
  let edgeSt: Record<string, EdgeState> = {};
  let vars: Record<string, string> = {};
  const seen = new Set<number>();
  let hlCell: [number, number] | null = null;

  const resetEdges = () => {
    edgeSt = {};
    for (const e of edges) edgeSt[e.id] = 'default';
  };
  resetEdges();

  const snap = (line: number | number[], description: string) => {
    const nodes: Record<string, NodeState> = {};
    for (let v = 1; v <= N; v++) nodes[String(v)] = seen.has(v) ? 'visited' : 'default';
    Object.assign(nodes, nodeSt);
    const badges: Record<string, string> = {};
    for (const v of seen) badges[String(v)] = `d=${depth[v]}`;
    const structures: StructureView[] = [
      {
        kind: 'array',
        title: 'depth[]',
        items: Array.from({ length: N }, (_, i) => ({
          label: String(i + 1),
          value: seen.has(i + 1) ? String(depth[i + 1]) : '-',
        })),
      },
    ];
    for (let k = 0; k < LOG; k++) {
      structures.push({
        kind: 'array',
        title: `up[v][${k}] (tổ tiên thứ ${1 << k})`,
        items: Array.from({ length: N }, (_, i) => ({
          label: String(i + 1),
          value: up[i + 1][k] ? String(up[i + 1][k]) : '-',
          state:
            hlCell && hlCell[0] === i + 1 && hlCell[1] === k ? ('new' as const) : ('default' as const),
        })),
      });
    }
    steps.push({
      line,
      description,
      nodes,
      edges: { ...edgeSt },
      badges,
      structures,
      variables: { ...vars },
    });
  };

  // Tô các cạnh trên đường đi từ x lên tổ tiên y.
  const markPath = (x: number, y: number, st: EdgeState) => {
    let c = x;
    while (c !== y && parentOf[c]) {
      edgeSt[`${parentOf[c]}-${c}`] = st;
      c = parentOf[c];
    }
  };

  // Giai đoạn 1: DFS tính depth và up[v][0].
  const dfs = (u: number, p: number) => {
    up[u][0] = p;
    seen.add(u);
    nodeSt = { [String(u)]: 'active' };
    hlCell = [u, 0];
    vars = { u: String(u), p: String(p) };
    snap(
      L('up[u][0] = p;'),
      u === p
        ? `Gốc 1: depth[1] = 0 và up[1][0] = 1. Gốc tự làm cha của chính nó, nên bước nhảy nào vượt quá gốc cũng dừng ở gốc.`
        : `Thăm ${u}: depth[${u}] = depth[${p}] + 1 = ${depth[u]}, cha trực tiếp up[${u}][0] = ${p}.`,
    );
    for (const v of adj[u]) {
      if (v === p) continue;
      depth[v] = depth[u] + 1;
      edgeSt[`${u}-${v}`] = 'tree';
      dfs(v, u);
    }
  };
  dfs(1, 1);
  nodeSt = {};
  hlCell = null;
  vars = {};

  // Giai đoạn 2: dựng bảng nhảy nhị phân.
  for (let k = 1; k < LOG; k++) {
    for (let v = 1; v <= N; v++) {
      const mid = up[v][k - 1];
      up[v][k] = up[mid][k - 1];
      nodeSt = { [String(v)]: 'active', [String(mid)]: 'frontier', [String(up[v][k])]: 'highlight' };
      hlCell = [v, k];
      vars = { k: String(k), v: String(v) };
      snap(
        L('up[v][k] = up[up[v][k - 1]][k - 1];'),
        `up[${v}][${k}] = up[up[${v}][${k - 1}]][${k - 1}] = up[${mid}][${k - 1}] = ${up[v][k]}, ` +
          `vì nhảy ${1 << k} bước bằng nhảy ${1 << (k - 1)} bước hai lần.`,
      );
      // Hỏi ở ô đầu tiên có kết quả khác gốc (tránh ô hiển nhiên bằng 1).
      if (!askedBuild && k === 1 && up[v][k] !== 1) {
        askedBuild = true;
        attachPredict(
          steps,
          `Ô kế tiếp: \`up[${v}][${k}]\`. Theo công thức đang tô, ô này bằng mấy?`,
          String(up[v][k]),
          [String(mid), String(up[up[v][k]][0]), String(v)],
          1,
          `up[${v}][${k - 1}] = ${mid}, rồi nhảy tiếp ${1 << (k - 1)} bước từ ${mid}: ` +
            `up[${mid}][${k - 1}] = ${up[v][k]}.`,
        );
      }
    }
  }
  nodeSt = {};
  hlCell = null;
  vars = {};
  snap(L('void build(int n)'), 'Bảng up đã dựng xong. Mỗi truy vấn LCA giờ chỉ cần O(log n) bước nhảy.');

  // Giai đoạn 3: trả lời truy vấn.
  const lca = (u0: number, v0: number): number => {
    let u = u0;
    let v = v0;
    resetEdges();
    nodeSt = { [String(u)]: 'active', [String(v)]: 'active' };
    vars = { u: String(u), v: String(v) };
    snap(L('int lca(int u, int v)'), `Truy vấn lca(${u0}, ${v0}).`);
    if (depth[u] < depth[v]) {
      [u, v] = [v, u];
      vars = { u: String(u), v: String(v) };
      snap(L('swap(u, v)'), `depth[${v}] < depth[${u}] nên đổi chỗ để u luôn là đỉnh sâu hơn.`);
    }
    const diff = depth[u] - depth[v];
    vars = { u: String(u), v: String(v), diff: String(diff) };
    snap(
      L('int diff = depth[u] - depth[v];'),
      `diff = depth[${u}] - depth[${v}] = ${depth[u]} - ${depth[v]} = ${diff} ` +
        `(nhị phân ${diff.toString(2)}), nên cần nâng u lên ${diff} mức.`,
    );
    for (let k = 0; k < LOG; k++) {
      if (((diff >> k) & 1) === 0) continue;
      const nu = up[u][k];
      markPath(u, nu, 'active');
      vars = { u: String(nu), v: String(v), diff: String(diff), k: String(k) };
      nodeSt = { [String(nu)]: 'active', [String(v)]: 'active', [String(u)]: 'frontier' };
      snap(
        L('if (diff >> k & 1) u = up[u][k];'),
        `Bit ${k} của diff bằng 1: u = up[${u}][${k}] = ${nu} (nhảy ${1 << k} bước).`,
      );
      if (!askedLift && diff > 1) {
        askedLift = true;
        attachPredict(
          steps,
          `Với \`diff = ${diff}\`, vòng \`for k\` đưa u = ${u} lên. Lần nhảy đầu tiên đưa u tới đỉnh nào?`,
          String(nu),
          Array.from({ length: LOG }, (_, j) => String(up[u][j])),
          0,
          `diff = ${diff} = ${diff.toString(2)}₂, bit thấp nhất bằng 1 là bit ${k}, ` +
            `nên u = up[${u}][${k}] = ${nu}.`,
        );
      }
      u = nu;
    }
    if (u === v) {
      nodeSt = { [String(u)]: 'highlight' };
      vars = { u: String(u), v: String(v) };
      snap(L('if (u == v) return u;'), `Sau khi về cùng độ sâu thì u = v = ${u}, tức ${v0} là tổ tiên của ${u0}. Vậy LCA = ${u}.`);
      return u;
    }
    snap(L('if (u == v) return u;'), `u = ${u} ≠ v = ${v} dù đã cùng độ sâu ${depth[u]}, nên cho hai đỉnh nhảy đồng thời.`);
    for (let k = LOG - 1; k >= 0; k--) {
      const a = up[u][k];
      const b = up[v][k];
      vars = { u: String(u), v: String(v), k: String(k) };
      if (a !== b) {
        markPath(u, a, 'active');
        markPath(v, b, 'active');
        nodeSt = { [String(a)]: 'active', [String(b)]: 'active' };
        vars = { u: String(a), v: String(b), k: String(k) };
        snap(
          [L('            u = up[u][k];'), L('            v = up[v][k];')],
          `up[${u}][${k}] = ${a} ≠ up[${v}][${k}] = ${b}, tức tổ tiên thứ ${1 << k} còn khác nhau nên ` +
            `LCA nằm cao hơn. Nhảy cả hai: u = ${a}, v = ${b}.`,
        );
        if (!askedDiff) {
          askedDiff = true;
          attachPredict(
            steps,
            `Xét $k = ${k}$ với u = ${u}, v = ${v}. Bước kế tiếp làm gì?`,
            `Nhảy cả hai: u = ${a}, v = ${b}`,
            [
              `Không nhảy vì u, v đã cùng độ sâu`,
              `Trả về LCA = ${a}`,
              `Chỉ nhảy u: u = ${a}`,
            ],
            2,
            `up[${u}][${k}] = ${a} khác up[${v}][${k}] = ${b} nên tổ tiên chung còn ở cao hơn; ` +
              'nhảy cả hai mà vẫn ở dưới LCA.',
          );
        }
        u = a;
        v = b;
      } else {
        snap(
          L('if (up[u][k] != up[v][k])'),
          `up[${u}][${k}] = up[${v}][${k}] = ${a}: nhảy ${1 << k} bước sẽ tới tổ tiên chung ` +
            '(có thể vượt quá LCA) nên không nhảy.',
        );
        if (!askedSame) {
          askedSame = true;
          attachPredict(
            steps,
            `Xét $k = ${k}$ với u = ${u}, v = ${v}. Bước kế tiếp làm gì?`,
            'Không nhảy vì `up[u][k] == up[v][k]`',
            [
              `Nhảy cả hai: u = ${a}, v = ${b}`,
              `Trả về LCA = ${a}`,
            ],
            1,
            `up[${u}][${k}] = up[${v}][${k}] = ${a} là tổ tiên chung nhưng có thể cao hơn LCA, ` +
              'nên không nhảy và thử bước nhỏ hơn.',
          );
        }
      }
    }
    const ans = up[u][0];
    edgeSt[`${ans}-${u}`] = 'tree';
    edgeSt[`${ans}-${v}`] = 'tree';
    nodeSt = { [String(ans)]: 'highlight', [String(u)]: 'frontier', [String(v)]: 'frontier' };
    vars = { u: String(u), v: String(v) };
    snap(
      L('return up[u][0];'),
      `u = ${u} và v = ${v} là hai con khác nhau của cùng một đỉnh, nên LCA = up[${u}][0] = ${ans}.`,
    );
    return ans;
  };

  const answers: string[] = [];
  for (const [a, b] of QUERIES) answers.push(`lca(${a}, ${b}) = ${lca(a, b)}`);
  resetEdges();
  nodeSt = {};
  vars = {};
  snap(L('// main:'), `Kết quả: ${answers.join('; ')}.`);
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'lca',
  title: 'LCA bằng binary lifting',
  code,
  graph: {
    directed: false,
    nodes: [
      { id: '1', x: 50, y: 8 },
      { id: '2', x: 32, y: 22 },
      { id: '3', x: 72, y: 22 },
      { id: '4', x: 18, y: 36 },
      { id: '5', x: 48, y: 36 },
      { id: '6', x: 10, y: 50 },
      { id: '7', x: 28, y: 50 },
      { id: '8', x: 54, y: 50 },
      { id: '9', x: 10, y: 64 },
    ],
    edges,
  },
  legend: [
    { kind: 'node', state: 'active', label: 'u, v hiện tại hoặc đỉnh đang xét' },
    { kind: 'node', state: 'frontier', label: 'Vị trí trước bước nhảy hoặc đỉnh trung gian' },
    { kind: 'node', state: 'highlight', label: 'Kết quả (tổ tiên tìm được)' },
    { kind: 'node', state: 'visited', label: 'Đã thăm trong DFS' },
    { kind: 'edge', state: 'tree', label: 'Cạnh cây đã duyệt hoặc cạnh nối tới LCA' },
    { kind: 'edge', state: 'active', label: 'Đoạn vừa nhảy qua' },
  ],
  buildTrace,
};

export default viz;
