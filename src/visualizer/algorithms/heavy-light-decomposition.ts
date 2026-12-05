import { inputInt, inputList } from '../customInput';
import { layoutGraph } from '../algorithms-shared/layout';
import type {
  AlgorithmVisualization,
  BoardCell,
  BoardView,
  EdgeState,
  NodeState,
  TraceStep,
  VizGraph,
  VizInputIssue,
  VizInputSpec,
  VizInputValues,
} from '../types';
// Cùng cách nhập cây bằng mảng cha với bài LCA, nên dùng chung phần đọc và kiểm.
import { parentIssue, plainGraph, treeOf } from './lca';

const code = [
  'vector<int> adj[N];',
  'int par[N], dep[N], sz[N], heavy[N];',
  'int head[N], pos[N], cur = 0;',
  '',
  '// dfs1: tính sz và con nặng heavy',
  'void dfs1(int u) {',
  '    sz[u] = 1; heavy[u] = 0;',
  '    for (int v : adj[u]) if (v != par[u]) {',
  '        par[v] = u; dep[v] = dep[u] + 1;',
  '        dfs1(v);',
  '        sz[u] += sz[v];',
  '        if (heavy[u] == 0 || sz[v] > sz[heavy[u]])',
  '            heavy[u] = v;',
  '    }',
  '}',
  '',
  '// dfs2: gán head và pos, con nặng trước',
  'void dfs2(int u, int h) {',
  '    head[u] = h; pos[u] = cur++;',
  '    if (heavy[u]) dfs2(heavy[u], h);',
  '    for (int v : adj[u])',
  '        if (v != par[u] && v != heavy[u])',
  '            dfs2(v, v);  // con nhẹ: chuỗi mới',
  '}',
  '',
  'vector<pair<int, int>> pathSegs(int u, int v) {',
  '    vector<pair<int, int>> segs;',
  '    while (head[u] != head[v]) {',
  '        if (dep[head[u]] < dep[head[v]]) swap(u, v);',
  '        segs.push_back({pos[head[u]], pos[u]});',
  '        u = par[head[u]];',
  '    }',
  '    if (dep[u] > dep[v]) swap(u, v);',
  '    segs.push_back({pos[u], pos[v]});',
  '    return segs;',
  '}',
  '',
  '// main: dfs1(1); dfs2(1, 1); pathSegs(8, 11);',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const i = lines.findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(needle);
  return i + 1;
};

/** Số đỉnh tối đa: cây 12 đỉnh còn đọc rõ badge head/pos ở màn 360px. */
const N_MAX = 12;
/**
 * Dữ liệu mẫu, ở dạng học sinh nhập: mảng cha p[1..n] (gốc ghi 0) của cây gốc 1
 * với các cạnh 1-2, 1-3, 2-4, 2-5, 3-6, 4-7, 4-8, 5-9, 6-10, 6-11, và truy vấn
 * đường 8–11.
 */
const SAMPLE = { p: [0, 1, 1, 2, 2, 3, 4, 4, 5, 6, 6], u: 8, v: 11 };
const edgeId = (p: number, c: number): string => `${p}-${c}`;

/** Dữ liệu của lượt chạy: dữ liệu của em, hoặc dữ liệu mẫu khi không truyền `input`. */
function dataOf(input?: VizInputValues) {
  const p = inputList(input, 'p', SAMPLE.p);
  return { p, tree: treeOf(p), u: inputInt(input, 'u', SAMPLE.u), v: inputInt(input, 'v', SAMPLE.v) };
}

const graph: VizGraph = {
  directed: false,
  nodes: [
    { id: '1', x: 50, y: 8 },
    { id: '2', x: 28, y: 24 },
    { id: '3', x: 72, y: 24 },
    { id: '4', x: 16, y: 40 },
    { id: '5', x: 40, y: 40 },
    { id: '6', x: 72, y: 40 },
    { id: '7', x: 8, y: 58 },
    { id: '8', x: 24, y: 58 },
    { id: '9', x: 40, y: 58 },
    { id: '10', x: 62, y: 58 },
    { id: '11', x: 82, y: 58 },
  ],
  edges: plainGraph(treeOf(SAMPLE.p)).edges,
};

function graphFor(input: VizInputValues): VizGraph {
  const { p, tree } = dataOf(input);
  // Đúng cây mẫu thì giữ hình vẽ tay; khác thì xếp theo tầng từ gốc, vẽ từ trên xuống.
  if (JSON.stringify(p) === JSON.stringify(SAMPLE.p)) return graph;
  return layoutGraph(plainGraph(tree), { mode: 'tree', root: String(tree.root) });
}

/** Code với dữ liệu của em: chỉ dòng main đổi (gốc và truy vấn), số dòng giữ nguyên. */
function codeFor(input: VizInputValues): string {
  const { tree, u, v } = dataOf(input);
  const r = tree.root;
  return code.replace(
    '// main: dfs1(1); dfs2(1, 1); pathSegs(8, 11);',
    `// main: dfs1(${r}); dfs2(${r}, ${r}); pathSegs(${u}, ${v});`,
  );
}

/** Ô một đầu của đường cần tách. */
const endField = (id: string, label: string, sample: number) => ({
  id,
  label,
  kind: 'int' as const,
  default: sample,
  min: 1,
  max: N_MAX,
  rangeWhy: `vì cây có nhiều nhất ${N_MAX} đỉnh, đánh số từ 1`,
});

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
      lengthWhy: `vì mảng pos có một ô cho mỗi đỉnh, quá ${N_MAX} ô thì bảng và badge head/pos chật trên điện thoại`,
      hint:
        'Số thứ v là cha của đỉnh v; đúng một đỉnh ghi 0, đó là gốc. ' +
        'Ví dụ 0 1 1 2: gốc 1, cha của 2 và 3 là 1, cha của 4 là 2. n là số phần tử em nhập.',
    },
    { ...endField('u', 'Đường cần tách: đỉnh u', SAMPLE.u), hint: 'pathSegs(u, v) tách đường đi từ u tới v.' },
    endField('v', 'Đường cần tách: đỉnh v', SAMPLE.v),
  ],
  check: (v) => {
    const issues: VizInputIssue[] = [];
    if (!Array.isArray(v.p)) return issues;
    const n = v.p.length;
    const bad = parentIssue(v.p);
    if (bad) issues.push({ field: 'p', message: bad });
    for (const id of ['u', 'v']) {
      const x = v[id];
      if (typeof x === 'number' && x > n) {
        issues.push({
          field: id,
          message: `Đỉnh ${id} = ${x} không có trong cây: cây em nhập có n = ${n} đỉnh, đánh số từ 1 đến ${n}.`,
        });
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
  const data = dataOf(input);
  const N = data.tree.n;
  const ROOT = data.tree.root;
  const QU = data.u;
  const QV = data.v;
  const edges = plainGraph(data.tree).edges;
  const steps: TraceStep[] = [];
  // Đánh dấu sự kiện đã hỏi để chọn điểm dừng "đoán bước kế".
  let askedTie = false;
  let askedHeavy = false;
  let askedLight = false;
  let askedSeg = false;
  let segCount = 0;
  const adj: number[][] = Array.from({ length: N + 1 }, () => []);
  for (const [u, v] of data.tree.links) {
    adj[u].push(v);
    adj[v].push(u);
  }
  for (const a of adj) a.sort((x, y) => x - y);
  const par = Array<number>(N + 1).fill(0);
  const dep = Array<number>(N + 1).fill(0);
  const sz = Array<number>(N + 1).fill(0);
  const heavy = Array<number>(N + 1).fill(0);
  const head = Array<number>(N + 1).fill(0);
  const pos = Array<number>(N + 1).fill(-1);
  const at = Array<number>(N).fill(0); // at[p]: đỉnh có pos = p
  let cur = 0;

  let phase = 1;
  const finished = new Set<number>(); // giai đoạn 1: đã tính xong sz
  const callStack: number[] = [];
  let nodeSt: Record<string, NodeState> = {};
  let edgeSt: Record<string, EdgeState> = {};
  let vars: Record<string, string> = {};
  // Giai đoạn 3: các đỉnh, cạnh và ô đã lấy; ô của đoạn vừa lấy.
  const takenNodes = new Set<number>();
  const takenEdges = new Set<string>();
  const takenCells = new Set<number>();
  let activeCells = new Set<number>();
  let jumpEdge = '';
  let segText: string[] = [];

  for (const e of edges) edgeSt[e.id] = 'muted';

  const board = (): BoardView => {
    const cells: BoardCell[] = [];
    for (let p = 0; p < N; p++) {
      if (p >= cur) {
        cells.push({ value: '-', state: 'muted' });
        continue;
      }
      let state: BoardCell['state'] = 'default';
      if (phase === 2 && p === cur - 1) state = 'swap';
      if (takenCells.has(p)) state = 'selected';
      if (activeCells.has(p)) state = 'active';
      cells.push({ value: String(at[p]), state });
    }
    const caption =
      phase === 1
        ? 'Mảng theo pos: chưa gán (giai đoạn 1 chỉ tính sz và con nặng)'
        : phase === 2
          ? 'Ô thứ p ghi đỉnh có pos = p; mỗi chuỗi nặng là một đoạn liên tiếp'
          : `Truy vấn đường ${QU}–${QV}: ô đang xử lý là đoạn vừa lấy`;
    return {
      rows: [{ label: 'đỉnh', cells }],
      colLabels: Array.from({ length: N }, (_, p) => String(p)),
      caption,
    };
  };

  const snap = (line: number | number[], description: string) => {
    const nodes: Record<string, NodeState> = {};
    const badges: Record<string, string> = {};
    for (let v = 1; v <= N; v++) {
      let st: NodeState;
      if (phase === 1) {
        st = finished.has(v) ? 'visited' : callStack.includes(v) ? 'frontier' : 'muted';
        if (finished.has(v)) badges[String(v)] = `sz=${sz[v]}`;
      } else if (phase === 2) {
        st = pos[v] >= 0 ? 'visited' : 'muted';
        if (callStack.includes(v)) st = 'frontier';
        if (pos[v] >= 0) badges[String(v)] = `${head[v]}/${pos[v]}`;
      } else {
        st = takenNodes.has(v) ? 'highlight' : 'default';
        badges[String(v)] = `${head[v]}/${pos[v]}`;
      }
      nodes[String(v)] = st;
    }
    Object.assign(nodes, nodeSt);
    const es: Record<string, EdgeState> = { ...edgeSt };
    if (phase === 3) {
      for (const id of takenEdges) es[id] = 'highlight';
      if (jumpEdge) es[jumpEdge] = 'active';
    }
    steps.push({
      line,
      description,
      nodes,
      edges: es,
      badges,
      structures: [
        {
          kind: 'list',
          title: phase === 3 ? 'segs (các đoạn pos đã lấy)' : 'Ngăn xếp đệ quy',
          items:
            phase === 3
              ? segText.map((s, k) => ({
                  label: s,
                  state: k === segText.length - 1 && activeCells.size > 0 ? 'new' : 'default',
                }))
              : callStack.map((u, k) => ({
                  label: phase === 1 ? `dfs1(${u})` : `dfs2(${u}, ${head[u]})`,
                  state: k === callStack.length - 1 ? 'active' : 'default',
                })),
        },
      ],
      variables: { ...vars },
      board: board(),
    });
  };

  snap(
    L('vector<int> adj[N];'),
    `Cây ${N} đỉnh, gốc ${ROOT}. Mục tiêu: cắt cây thành các chuỗi nặng để mọi đường đi chỉ cắt ` +
      'qua ít chuỗi, mỗi chuỗi là một đoạn liên tiếp trên mảng.',
  );

  // Giai đoạn 1: dfs1 tính sz và con nặng (duyệt hậu thứ tự).
  const dfs1 = (u: number) => {
    callStack.push(u);
    sz[u] = 1;
    heavy[u] = 0;
    const kids: number[] = [];
    for (const v of adj[u]) {
      if (v === par[u]) continue;
      par[v] = u;
      dep[v] = dep[u] + 1;
      dfs1(v);
      sz[u] += sz[v];
      if (heavy[u] === 0 || sz[v] > sz[heavy[u]]) heavy[u] = v;
      kids.push(v);
    }
    finished.add(u);
    for (const v of kids) edgeSt[edgeId(u, v)] = v === heavy[u] ? 'tree' : 'default';
    nodeSt = { [String(u)]: 'active' };
    if (heavy[u]) nodeSt[String(heavy[u])] = 'highlight';
    vars = { u: String(u), 'sz[u]': String(sz[u]), 'heavy[u]': String(heavy[u]) };
    if (kids.length === 0) {
      snap(L('sz[u] = 1; heavy[u] = 0;'), `Đỉnh ${u} là lá: sz[${u}] = 1, không có con nặng.`);
    } else {
      const sum = kids.map((v) => `sz[${v}]`).join(' + ');
      const maxSz = sz[heavy[u]];
      const ties = kids.filter((v) => sz[v] === maxSz);
      let why: string;
      if (kids.length === 1) why = `Chỉ có một con nên ${heavy[u]} là con nặng.`;
      else if (ties.length > 1)
        why =
          `Các con ${ties.join(', ')} cùng sz = ${maxSz}; phép so sánh dùng dấu > chặt ` +
          `nên giữ con gặp trước là ${heavy[u]}.`;
      else why = `Con ${heavy[u]} có cây con lớn nhất (sz = ${maxSz}) nên là con nặng.`;
      snap(
        L('if (heavy[u] == 0 || sz[v] > sz[heavy[u]])'),
        `sz[${u}] = 1 + ${sum} = ${sz[u]}. ${why} Cạnh ${u}–${heavy[u]} là cạnh nặng.`,
      );
      // Một câu cho trường hợp hòa sz, một câu cho trường hợp có con lớn nhất rõ ràng.
      const tie = ties.length > 1;
      if (kids.length > 1 && (tie ? !askedTie : !askedHeavy)) {
        if (tie) askedTie = true;
        else askedHeavy = true;
        const deepest = heavy[heavy[u]] || kids[kids.length - 1];
        attachPredict(
          steps,
          `\`dfs1(${u})\` đã duyệt xong mọi con. Con nặng \`heavy[${u}]\` là đỉnh nào?`,
          String(heavy[u]),
          [...kids.filter((x) => x !== heavy[u]).map(String), String(deepest), '0'],
          tie ? 0 : 1,
          tie
            ? `Các con cùng sz = ${maxSz}; điều kiện dùng \`>\` chặt nên con gặp trước được giữ.`
            : `So sz các con: con ${heavy[u]} có sz = ${maxSz} lớn nhất.`,
        );
      }
    }
    callStack.pop();
  };
  dfs1(ROOT);
  nodeSt = {};
  vars = {};
  snap(
    L('void dfs1(int u)'),
    'Xong giai đoạn 1: mỗi đỉnh trong có đúng một cạnh nặng xuống con. Đi qua cạnh nhẹ thì sz giảm ít nhất ' +
      'một nửa, nên đường từ gốc chỉ qua tối đa log n cạnh nhẹ.',
  );

  // Giai đoạn 2: dfs2 gán head và pos, đi con nặng trước.
  phase = 2;
  const dfs2 = (u: number, h: number) => {
    head[u] = h;
    pos[u] = cur;
    at[cur] = u;
    cur++;
    callStack.push(u);
    nodeSt = { [String(u)]: 'active' };
    vars = { u: String(u), h: String(h), 'pos[u]': String(pos[u]), cur: String(cur) };
    const p = par[u];
    let why: string;
    if (u === ROOT) why = 'Gốc mở chuỗi đầu tiên.';
    else if (h === u) why = `${u} là con nhẹ của ${p} nên mở chuỗi mới, head[${u}] = ${u}.`;
    else why = `${u} là con nặng của ${p} nên nối tiếp chuỗi của ${p}, head[${u}] = ${h}.`;
    snap(
      L('head[u] = h; pos[u] = cur++;'),
      `${why} pos[${u}] = ${pos[u]}. Badge ghi head/pos = ${h}/${pos[u]}.`,
    );
    if (!askedLight && u !== ROOT && h === u) {
      askedLight = true;
      const hp = head[p];
      attachPredict(
        steps,
        `Lời gọi \`dfs2\` kế tiếp thăm đỉnh ${u}. Bước này gán head/pos của ${u} thành gì?`,
        `${u}/${pos[u]}`,
        [`${hp}/${pos[u]}`, `${u}/${pos[u] - 1}`, `${p}/${pos[u]}`],
        3,
        `${u} không phải con nặng của ${p} nên gọi \`dfs2(${u}, ${u})\` mở chuỗi mới; ` +
          `pos lấy giá trị \`cur\` hiện tại là ${pos[u]}.`,
      );
    }
    if (heavy[u]) dfs2(heavy[u], h);
    for (const v of adj[u]) if (v !== par[u] && v !== heavy[u]) dfs2(v, v);
    callStack.pop();
  };
  dfs2(ROOT, ROOT);

  // Liệt kê các chuỗi theo thứ tự pos.
  const chains: string[] = [];
  for (let p = 0; p < N; ) {
    const h = at[p];
    let q = p;
    const verts: number[] = [];
    while (q < N && head[at[q]] === h) verts.push(at[q++]);
    chains.push(`${verts.join('-')} → [${p}, ${q - 1}]`);
    p = q;
  }
  nodeSt = {};
  vars = {};
  snap(
    L('void dfs2(int u, int h)'),
    `Xong giai đoạn 2. Các chuỗi: ${chains.join('; ')}. Mỗi chuỗi nằm liền nhau trên mảng.`,
  );

  // Giai đoạn 3: tách đường u–v thành các đoạn pos.
  phase = 3;
  let u = QU;
  let v = QV;
  const uvState = () => {
    nodeSt = { [String(u)]: 'active', [String(v)]: 'frontier' };
    vars = {
      u: String(u),
      v: String(v),
      'head[u]': String(head[u]),
      'head[v]': String(head[v]),
    };
  };
  uvState();
  snap(
    L('vector<pair<int, int>> pathSegs'),
    `Truy vấn đường ${QU}–${QV}: u = ${QU}, v = ${QV}. Badge head/pos cho biết mỗi đỉnh ` +
      'thuộc chuỗi nào và nằm ở ô nào của mảng.',
  );
  // Thêm vào tập đã lấy mọi đỉnh và cạnh của chuỗi từ x lên tới top.
  const takeChain = (x: number, top: number) => {
    let c = x;
    takenNodes.add(c);
    while (c !== top) {
      takenEdges.add(edgeId(par[c], c));
      c = par[c];
      takenNodes.add(c);
    }
  };
  while (head[u] !== head[v]) {
    jumpEdge = '';
    activeCells = new Set<number>();
    const du = dep[head[u]];
    const dv = dep[head[v]];
    if (du < dv) {
      uvState();
      snap(
        [L('while (head[u] != head[v])'), L('swap(u, v);')],
        `head[${u}] = ${head[u]} ≠ head[${v}] = ${head[v]}. dep[${head[u]}] = ${du} < ` +
          `dep[${head[v]}] = ${dv} nên đổi chỗ: luôn xử lý đỉnh có head sâu hơn.`,
      );
      [u, v] = [v, u];
      uvState();
    } else {
      uvState();
      snap(
        [L('while (head[u] != head[v])'), L('if (dep[head[u]] < dep[head[v]])')],
        `head[${u}] = ${head[u]} ≠ head[${v}] = ${head[v]}. dep[${head[u]}] = ${du} ≥ ` +
          `dep[${head[v]}] = ${dv} nên giữ u = ${u}: head của u sâu hơn hoặc bằng.`,
      );
    }
    const lo = pos[head[u]];
    const hi = pos[u];
    takeChain(u, head[u]);
    for (let p = lo; p <= hi; p++) {
      takenCells.add(p);
      activeCells.add(p);
    }
    segText.push(`[${lo}, ${hi}]`);
    const verts: number[] = [];
    for (let p = lo; p <= hi; p++) verts.push(at[p]);
    snap(
      L('segs.push_back({pos[head[u]], pos[u]});'),
      `Lấy đoạn [pos[head[u]], pos[u]] = [pos[${head[u]}], pos[${u}]] = [${lo}, ${hi}], ` +
        `gồm đỉnh ${verts.join(', ')}. Cả đoạn này nằm trên đường đi.`,
    );
    segCount++;
    if (!askedSeg && hi > lo) {
      askedSeg = true;
      attachPredict(
        steps,
        'Sau khi so độ sâu hai head (và đổi chỗ nếu cần), đoạn pos nào được thêm vào `segs`?',
        `[${lo}, ${hi}]`,
        [
          `[${pos[head[v]]}, ${pos[v]}]`,
          `[${hi}, ${hi}]`,
          `[${lo}, ${hi + 1}]`,
        ],
        2,
        `Sau khi đổi chỗ, u = ${u} có head ${head[u]} sâu hơn; đoạn là ` +
          `[pos[${head[u]}], pos[${u}]] = [${lo}, ${hi}].`,
      );
    }
    const nu = par[head[u]];
    jumpEdge = edgeId(nu, head[u]);
    takenEdges.add(jumpEdge);
    const old = u;
    u = nu;
    uvState();
    snap(
      L('u = par[head[u]];'),
      `u = par[head[${old}]] = par[${head[old]}] = ${u}. Nhảy qua cạnh nhẹ ${u}–${head[old]} ` +
        'để sang chuỗi phía trên.',
    );
    if (segCount === 2) {
      attachPredict(
        steps,
        `Đã lấy đoạn chuỗi của ${old} rồi chạy \`u = par[head[u]]\`. Vòng lặp kế tiếp lấy đoạn chuỗi bắt đầu từ \`head[u]\` mới, bằng mấy?`,
        String(head[u]),
        [String(u), String(head[old]), String(par[u])],
        0,
        `head[${old}] = ${head[old]}, cha của ${head[old]} là ${u}, nên u = ${u}. ` +
          `Đỉnh ${u} thuộc chuỗi có đầu head[${u}] = ${head[u]}, nên vòng kế lấy ` +
          `đoạn chuỗi bắt đầu từ ${head[u]}.`,
      );
    }
  }
  jumpEdge = '';
  activeCells = new Set<number>();
  uvState();
  snap(
    L('while (head[u] != head[v])'),
    u === v
      ? `u = v = ${u}: hai đầu đã là cùng một đỉnh nên hiển nhiên head[u] = head[v], thoát vòng lặp.`
      : `head[${u}] = head[${v}] = ${head[u]}: hai đỉnh đã cùng một chuỗi, thoát vòng lặp.`,
  );
  if (dep[u] > dep[v]) {
    const ou = u;
    [u, v] = [v, u];
    uvState();
    snap(
      L('if (dep[u] > dep[v]) swap(u, v);'),
      `dep[${ou}] = ${dep[ou]} > dep[${u}] = ${dep[u]} nên đổi chỗ để u là đỉnh nông hơn, ` +
        'tức pos[u] ≤ pos[v].',
    );
  }
  const lo = pos[u];
  const hi = pos[v];
  takeChain(v, u);
  for (let p = lo; p <= hi; p++) {
    takenCells.add(p);
    activeCells.add(p);
  }
  segText.push(`[${lo}, ${hi}]`);
  const lastVerts: number[] = [];
  for (let p = lo; p <= hi; p++) lastVerts.push(at[p]);
  nodeSt = {};
  vars = { u: String(u), v: String(v) };
  snap(
    L('segs.push_back({pos[u], pos[v]});'),
    `Đoạn cuối [pos[${u}], pos[${v}]] = [${lo}, ${hi}], gồm đỉnh ${lastVerts.join(', ')}. ` +
      `Đỉnh ${u} là LCA của ${QU} và ${QV}.`,
  );
  activeCells = new Set<number>();
  const pathVerts = [...takenNodes].sort((x, y) => x - y);
  segText = segText.slice();
  snap(
    L('return segs;'),
    `Kết quả: ${segText.length} đoạn ${segText.join(', ')}, phủ đúng ${pathVerts.length} đỉnh ` +
      `${pathVerts.join(', ')} của đường ${QU}–${QV}. Mỗi đoạn hỏi segment tree mất O(log n).`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'heavy-light-decomposition',
  title: 'Phân rã nặng nhẹ (HLD)',
  code,
  graph,
  graphFor,
  input,
  codeFor,
  legend: [
    { kind: 'node', state: 'active', label: 'Đỉnh đang xử lý hoặc u' },
    { kind: 'node', state: 'frontier', label: 'Lời gọi đang mở hoặc v' },
    { kind: 'node', state: 'highlight', label: 'Con nặng vừa chọn hoặc đỉnh đã lấy' },
    { kind: 'node', state: 'visited', label: 'Đã tính xong' },
    { kind: 'node', state: 'muted', label: 'Chưa tới' },
    { kind: 'edge', state: 'tree', label: 'Cạnh nặng' },
    { kind: 'edge', state: 'default', label: 'Cạnh nhẹ' },
    { kind: 'edge', state: 'highlight', label: 'Cạnh đã thuộc đường đi' },
    { kind: 'edge', state: 'active', label: 'Cạnh nhẹ vừa nhảy qua' },
  ],
  buildTrace,
};

export default viz;
