import { inputList, inputTuples, toTuples } from '../customInput';
import { layoutGraph } from '../algorithms-shared/layout';
import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  StructureView,
  TraceStep,
  VizEdge,
  VizGraph,
  VizInputIssue,
  VizInputSpec,
  VizInputValues,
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

const LOG = 3;
/** Độ sâu lớn nhất mà bảng up với LOG = 3 nhảy tới được: 1 + 2 + 4. */
const MAX_DEPTH = (1 << LOG) - 1;
/** Số đỉnh tối đa: cây 10 đỉnh còn đọc rõ nhãn và badge ở màn 360px. */
const N_MAX = 10;

/**
 * Dữ liệu mẫu, ở dạng học sinh nhập: mảng cha p[1..n] (gốc ghi 0) của cây gốc 1
 * với các cạnh 1-2, 1-3, 2-4, 2-5, 4-6, 4-7, 5-8, 6-9, và hai truy vấn.
 */
const SAMPLE = {
  p: [0, 1, 1, 2, 2, 4, 4, 5, 6],
  queries: [
    [9, 8],
    [7, 2],
  ],
};

/**
 * Cây có gốc đọc từ mảng cha đã kiểm. Dùng chung với heavy-light-decomposition
 * (cùng cách nhập cây bằng mảng cha nên cùng lời báo lỗi).
 */
export interface RootedTree {
  n: number;
  root: number;
  /** par[v] là cha của v (par[root] = 0); par[0] không dùng. */
  par: number[];
  /** Cạnh cha → con, theo thứ tự con tăng dần (con nhỏ hơn đứng bên trái khi vẽ). */
  links: [number, number][];
}

export function treeOf(p: readonly number[]): RootedTree {
  const par = [0, ...p];
  const root = p.indexOf(0) + 1;
  const links: [number, number][] = [];
  for (let v = 1; v <= p.length; v++) if (par[v] !== 0) links.push([par[v], v]);
  return { n: p.length, root, par, links };
}

/**
 * Lỗi đầu tiên khiến mảng cha p[1..n] không phải một cây có gốc, kèm lời giải
 * thích; null khi hợp lệ. Kiểm theo thứ tự: cha không tồn tại, tự làm cha, số
 * gốc (đỉnh ghi 0), chu trình (cũng là chỗ cây bị tách khỏi gốc), độ sâu.
 *
 * Parameters
 * ----------
 * p : mảng cha, p[v - 1] là cha của đỉnh v, 0 với gốc (đã qua kiểm khoảng của ô).
 * maxDepth : khai báo thì đỉnh cách gốc quá `value` cạnh bị chặn; `why` nối sau lời báo.
 */
export function parentIssue(p: readonly number[], maxDepth?: { value: number; why: string }): string | null {
  const n = p.length;
  for (let v = 1; v <= n; v++) {
    const x = p[v - 1];
    if (x > n) {
      return (
        `p[${v}] = ${x} nhưng cây chỉ có n = ${n} đỉnh (n là số phần tử em nhập, các đỉnh đánh số ` +
        `từ 1 đến ${n}), nên không có đỉnh ${x} để làm cha.`
      );
    }
    if (x === v) return `p[${v}] = ${v}: đỉnh ${v} không thể là cha của chính nó.`;
  }
  const roots = p.flatMap((x, i) => (x === 0 ? [i + 1] : []));
  if (roots.length === 0) {
    return (
      'Chưa có gốc: cây cần đúng một đỉnh không có cha, ghi 0 ở vị trí của đỉnh đó. ' +
      'Mọi đỉnh đều có cha thì đi theo cha mãi sẽ quay vòng.'
    );
  }
  if (roots.length > 1) {
    return (
      `Có ${roots.length} đỉnh ghi 0 (đỉnh ${roots.join(', ')}) nên có ${roots.length} gốc, tức là ` +
      'nhiều cây rời nhau, không liên thông. Cây chỉ có một gốc: giữ 0 ở một đỉnh, các đỉnh kia ghi cha của chúng.'
    );
  }
  const root = roots[0];
  // Đỉnh nào đi theo cha không tới được gốc thì nằm trên hoặc treo vào một chu trình.
  const depth = Array<number>(n + 1).fill(-1);
  depth[root] = 0;
  const depthOf = (v: number): number => {
    const path: number[] = [];
    let c = v;
    while (depth[c] === -1 && path.length <= n) {
      path.push(c);
      c = p[c - 1];
    }
    if (depth[c] === -1) return -1;
    for (let k = path.length - 1, d = depth[c] + 1; k >= 0; k--, d++) depth[path[k]] = d;
    return depth[v];
  };
  const lost: number[] = [];
  for (let v = 1; v <= n; v++) if (depthOf(v) === -1) lost.push(v);
  if (lost.length > 0) {
    // Tìm chu trình bằng cách đi theo cha từ đỉnh lạc đầu tiên tới khi gặp lại một đỉnh.
    const order: number[] = [];
    let c = lost[0];
    while (!order.includes(c)) {
      order.push(c);
      c = p[c - 1];
    }
    const cycle = order.slice(order.indexOf(c));
    return (
      `Mảng cha có chu trình ${[...cycle, cycle[0]].join(' → ')}: đi theo cha từ ${cycle[0]} quay lại ` +
      `chính nó, không bao giờ tới gốc ${root}. Vì vậy ${lost.length > 1 ? `các đỉnh ${lost.join(', ')}` : `đỉnh ${lost[0]}`} ` +
      'bị tách khỏi gốc (không liên thông), đây không phải một cây.'
    );
  }
  if (maxDepth) {
    const deepest = depth.indexOf(Math.max(...depth));
    if (depth[deepest] > maxDepth.value) {
      return `Đỉnh ${deepest} cách gốc ${root} tới ${depth[deepest]} cạnh, ${maxDepth.why}.`;
    }
  }
  return null;
}

/** Dữ liệu của lượt chạy: dữ liệu của em, hoặc dữ liệu mẫu khi không truyền `input`. */
function dataOf(input?: VizInputValues) {
  const p = inputList(input, 'p', SAMPLE.p);
  return { p, tree: treeOf(p), queries: inputTuples(input, 'queries', 2, SAMPLE.queries) };
}

/** Đồ thị cây (chưa có toạ độ): đỉnh 1..n, cạnh cha → con với id "cha-con". */
export function plainGraph(tree: RootedTree): VizGraph {
  return {
    directed: false,
    nodes: Array.from({ length: tree.n }, (_, i) => ({ id: String(i + 1), x: 0, y: 0 })),
    edges: tree.links.map(([u, v]): VizEdge => ({ id: `${u}-${v}`, from: String(u), to: String(v) })),
  };
}

const graph: VizGraph = {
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
  edges: plainGraph(treeOf(SAMPLE.p)).edges,
};

function graphFor(input: VizInputValues): VizGraph {
  const { p, tree } = dataOf(input);
  // Đúng cây mẫu thì giữ hình vẽ tay; khác thì xếp theo tầng từ gốc, vẽ từ trên xuống.
  if (JSON.stringify(p) === JSON.stringify(SAMPLE.p)) return graph;
  return layoutGraph(plainGraph(tree), { mode: 'tree', root: String(tree.root) });
}

/** Code với dữ liệu của em: chỉ dòng main đổi (gốc và các truy vấn), số dòng giữ nguyên. */
function codeFor(input: VizInputValues): string {
  const { tree, queries } = dataOf(input);
  const r = tree.root;
  return code.replace(
    '// main: dfs(1, 1); build(n); lca(9, 8); lca(7, 2);',
    `// main: dfs(${r}, ${r}); build(n); ${queries.map(([u, v]) => `lca(${u}, ${v});`).join(' ')}`,
  );
}

const input: VizInputSpec = {
  fields: [
    {
      id: 'p',
      label: 'Mảng cha p[1..n] (gốc ghi 0)',
      kind: 'int-list',
      default: SAMPLE.p,
      min: 0,
      max: N_MAX,
      rangeWhy: `vì cây có nhiều nhất ${N_MAX} đỉnh, đánh số từ 1; số 0 dành cho gốc`,
      minLength: 2,
      maxLength: N_MAX,
      lengthWhy: `vì cây quá ${N_MAX} đỉnh thì nhãn depth trên điện thoại nhỏ khó đọc`,
      hint:
        'Số thứ v là cha của đỉnh v; đúng một đỉnh ghi 0, đó là gốc. ' +
        'Ví dụ 0 1 1 2: gốc 1, cha của 2 và 3 là 1, cha của 4 là 2. n là số phần tử em nhập. ' +
        `Mọi đỉnh cách gốc nhiều nhất ${MAX_DEPTH} cạnh, vì code khai báo LOG = ${LOG}.`,
    },
    {
      id: 'queries',
      label: 'Truy vấn lca(u, v): mỗi dòng "u v"',
      kind: 'int-tuples',
      size: 2,
      noun: 'truy vấn',
      default: SAMPLE.queries,
      min: 1,
      max: N_MAX,
      rangeWhy: `vì cây có nhiều nhất ${N_MAX} đỉnh, đánh số từ 1`,
      parts: [{ name: 'u' }, { name: 'v' }],
      minLength: 1,
      maxLength: 2,
      lengthWhy: 'vì mỗi truy vấn thêm khoảng mười bước, hai truy vấn là đủ thấy cả hai giai đoạn nhảy',
      hint: 'Một hoặc hai dòng, mỗi dòng hai đỉnh u v (từ 1 đến n).',
    },
  ],
  check: (v) => {
    const issues: VizInputIssue[] = [];
    if (!Array.isArray(v.p)) return issues;
    const n = v.p.length;
    const bad = parentIssue(v.p, {
      value: MAX_DEPTH,
      why:
        `nhưng code khai báo LOG = ${LOG} nên bảng up chỉ nhảy được tối đa 1 + 2 + 4 = ${MAX_DEPTH} bước. ` +
        `Hãy nhập cây thấp hơn (mọi đỉnh cách gốc nhiều nhất ${MAX_DEPTH} cạnh)`,
    });
    if (bad) issues.push({ field: 'p', message: bad });
    const qs = toTuples(v.queries, 2);
    for (let k = 0; k < qs.length; k++) {
      const out = qs[k].find((x) => x > n);
      if (out !== undefined) {
        issues.push({
          field: 'queries',
          message:
            `Truy vấn ${k === 0 ? 'đầu tiên' : `thứ ${k + 1}`} (${qs[k].join(' ')}): đỉnh ${out} không có ` +
            `trong cây vì cây chỉ có n = ${n} đỉnh (đánh số từ 1 đến ${n}).`,
        });
        break;
      }
    }
    return issues;
  },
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

function buildTrace(input?: VizInputValues): TraceStep[] {
  const { tree, queries } = dataOf(input);
  const N = tree.n;
  const ROOT = tree.root;
  const edges = plainGraph(tree).edges;
  const steps: TraceStep[] = [];
  // Đánh dấu sự kiện đã hỏi để chọn điểm dừng "đoán bước kế".
  let askedBuild = false;
  let askedLift = false;
  let askedSame = false;
  let askedDiff = false;
  const adj: number[][] = Array.from({ length: N + 1 }, () => []);
  const parentOf = Array<number>(N + 1).fill(0);
  for (const [u, v] of tree.links) {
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
        ? `Gốc ${u}: depth[${u}] = 0 và up[${u}][0] = ${u}. Gốc tự làm cha của chính nó, nên bước nhảy nào vượt quá gốc cũng dừng ở gốc.`
        : `Thăm ${u}: depth[${u}] = depth[${p}] + 1 = ${depth[u]}, cha trực tiếp up[${u}][0] = ${p}.`,
    );
    for (const v of adj[u]) {
      if (v === p) continue;
      depth[v] = depth[u] + 1;
      edgeSt[`${u}-${v}`] = 'tree';
      dfs(v, u);
    }
  };
  dfs(ROOT, ROOT);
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
      // Hỏi ở ô đầu tiên có kết quả khác gốc (tránh ô hiển nhiên bằng gốc).
      if (!askedBuild && k === 1 && up[v][k] !== ROOT) {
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
      // Đỉnh nông hơn (sau khi đổi chỗ là v) là tổ tiên của đỉnh sâu hơn.
      const deep = depth[u0] >= depth[v0] ? u0 : v0;
      const shallow = deep === u0 ? v0 : u0;
      snap(
        L('if (u == v) return u;'),
        u0 === v0
          ? `Hai đỉnh trùng nhau (u = v = ${u}) nên không cần nhảy. Vậy LCA = ${u}.`
          : `Sau khi về cùng độ sâu thì u = v = ${u}, tức ${shallow} là tổ tiên của ${deep}. Vậy LCA = ${u}.`,
      );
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
  for (const [a, b] of queries) answers.push(`lca(${a}, ${b}) = ${lca(a, b)}`);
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
  graph,
  graphFor,
  input,
  codeFor,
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
