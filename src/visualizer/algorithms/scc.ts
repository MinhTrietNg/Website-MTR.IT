import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  TraceStep,
  VizEdge,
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

const code = [
  'vector<int> adj[N];',
  'int num[N], low[N], comp[N], t = 0, nComp = 0;',
  'bool onStack[N];',
  'stack<int> st;',
  '',
  'void dfs(int u) {',
  '    num[u] = low[u] = ++t;',
  '    st.push(u);',
  '    onStack[u] = true;',
  '    for (int v : adj[u]) {',
  '        if (!num[v]) {',
  '            dfs(v);',
  '            low[u] = min(low[u], low[v]);',
  '        } else if (onStack[v]) {',
  '            low[u] = min(low[u], num[v]);',
  '        }',
  '    }',
  '    if (low[u] == num[u]) { // u là gốc của một SCC',
  '        nComp++;',
  '        int v;',
  '        do {',
  '            v = st.top(); st.pop();',
  '            onStack[v] = false;',
  '            comp[v] = nComp;',
  '        } while (v != u);',
  '    }',
  '}',
  '',
  '// main: for (int i = 1; i <= n; i++) if (!num[i]) dfs(i);',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const i = lines.findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(needle);
  return i + 1;
};

const SAMPLE = {
  n: 8,
  edges: [[1, 2], [2, 3], [3, 1], [2, 4], [4, 5], [5, 6], [6, 4], [6, 7], [7, 5], [7, 8]],
};
const SAMPLE_EDGES: VizEdge[] = SAMPLE.edges.map(([u, v]) => ({
  id: `${u}-${v}`,
  from: String(u),
  to: String(v),
}));
const SAMPLE_GRAPH: VizGraph = {
  directed: true,
  nodes: [
    { id: '1', x: 10, y: 14 },
    { id: '2', x: 30, y: 34 },
    { id: '3', x: 10, y: 54 },
    { id: '4', x: 50, y: 14 },
    { id: '5', x: 70, y: 34 },
    { id: '6', x: 50, y: 54 },
    { id: '7', x: 88, y: 54 },
    { id: '8', x: 90, y: 14 },
  ],
  edges: SAMPLE_EDGES,
};

/** Đồ thị của dữ liệu đang chạy (chưa có toạ độ). */
function dataOf(input?: VizInputValues) {
  const data = readGraphInput(input, SAMPLE, 2);
  return { data, plain: graphFromEdges(data.n, data.edges, { directed: true }) };
}

function graphFor(input: VizInputValues): VizGraph {
  const { data, plain } = dataOf(input);
  return sameGraph(data, SAMPLE) ? SAMPLE_GRAPH : layoutGraph(plain);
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

function buildTrace(input?: VizInputValues): TraceStep[] {
  const { data, plain } = dataOf(input);
  const N = data.n;
  const RAW = data.edges;
  const edges = plain.edges;
  const steps: TraceStep[] = [];
  // Đếm sự kiện để chọn điểm dừng "đoán bước kế".
  let onStackEdges = 0;
  let dropReturns = 0;
  let rootCount = 0;
  let nonRootCount = 0;
  // Hai lựa chọn cho câu "u có là gốc SCC không".
  const rootChoices = (u: number): [string, string] => [
    `${u} là gốc SCC: bắt đầu lấy khỏi stack`,
    `${u} không là gốc: để lại trong stack`,
  ];
  const adj: number[][] = Array.from({ length: N + 1 }, () => []);
  for (const [u, v] of RAW) adj[u].push(v);
  for (const a of adj) a.sort((x, y) => x - y);
  const num = Array<number>(N + 1).fill(0);
  const low = Array<number>(N + 1).fill(0);
  const comp = Array<number>(N + 1).fill(0);
  const onStack = Array<boolean>(N + 1).fill(false);
  const st: number[] = [];
  const nodeSt: Record<string, NodeState> = {};
  const edgeSt: Record<string, EdgeState> = {};
  for (let v = 1; v <= N; v++) nodeSt[String(v)] = 'default';
  for (const e of edges) edgeSt[e.id] = 'default';
  let t = 0;
  let nComp = 0;
  let vars: Record<string, string> = {};

  const snap = (line: number, description: string, hl: number[] = []) => {
    const badges: Record<string, string> = {};
    for (let v = 1; v <= N; v++) {
      if (comp[v]) badges[String(v)] = `SCC ${comp[v]}`;
      else if (num[v]) badges[String(v)] = `${num[v]}/${low[v]}`;
    }
    const arr = (title: string, a: number[]) => ({
      kind: 'array' as const,
      title,
      items: Array.from({ length: N }, (_, i) => ({
        label: String(i + 1),
        value: a[i + 1] ? String(a[i + 1]) : '-',
        state: hl.includes(i + 1) ? ('active' as const) : ('default' as const),
      })),
    });
    steps.push({
      line,
      description,
      nodes: { ...nodeSt },
      edges: { ...edgeSt },
      badges,
      structures: [
        {
          kind: 'stack',
          title: 'Stack Tarjan (st)',
          items: st.map((v, i) => ({
            label: String(v),
            state: i === st.length - 1 ? 'active' : 'default',
          })),
        },
        arr('num[]', num),
        arr('low[]', low),
      ],
      variables: { ...vars, t: String(t), nComp: String(nComp) },
    });
  };

  const dfs = (u: number) => {
    t++;
    num[u] = low[u] = t;
    st.push(u);
    onStack[u] = true;
    nodeSt[String(u)] = 'active';
    vars = { u: String(u) };
    snap(
      L('onStack[u] = true;'),
      `Vào dfs(${u}): gán num[${u}] = low[${u}] = ${t}, đẩy ${u} vào stack để chờ xếp vào SCC.`,
      [u],
    );
    for (const v of adj[u]) {
      const id = `${u}-${v}`;
      vars = { u: String(u), v: String(v) };
      if (!num[v]) {
        edgeSt[id] = 'tree';
        nodeSt[String(u)] = 'frontier';
        snap(L('dfs(v);'), `Cạnh ${u} → ${v}: đỉnh ${v} chưa thăm nên gọi đệ quy dfs(${v}).`);
        dfs(v);
        nodeSt[String(u)] = 'active';
        const old = low[u];
        low[u] = Math.min(low[u], low[v]);
        vars = { u: String(u), v: String(v) };
        snap(
          L('low[u] = min(low[u], low[v]);'),
          `Quay về ${u}: low[${u}] = min(${old}, low[${v}] = ${low[v]}) = ${low[u]}` +
            (comp[v]
              ? `. Đỉnh ${v} đã thuộc SCC ${comp[v]} nên low[${v}] lớn, không kéo low[${u}] xuống.`
              : low[u] < old
                ? `, giảm xuống vì từ cây con của ${v} có đường quay về đỉnh thăm sớm hơn.`
                : '.'),
          [u],
        );
        // Hỏi ở lần quay về đầu tiên làm low giảm: phân biệt dùng low[v] với num[v].
        if (!comp[v] && low[u] < old && ++dropReturns === 1) {
          attachPredict(
            steps,
            `\`dfs(${v})\` vừa kết thúc, quay về ${u} qua cạnh cây ${u} → ${v}. ` +
              `Sau bước này \`low[${u}]\` bằng mấy?`,
            String(low[u]),
            [String(num[v]), String(old)],
            2,
            `Với cạnh cây, code lấy low[${v}] = ${low[v]} chứ không phải num[${v}] = ${num[v]}: ` +
              `low[${u}] = min(${old}, ${low[v]}) = ${low[u]}, vì từ cây con của ${v} có đường về ` +
              'đỉnh thăm sớm hơn.',
          );
        }
      } else if (onStack[v]) {
        const old = low[u];
        low[u] = Math.min(low[u], num[v]);
        const prev = edgeSt[id];
        edgeSt[id] = 'active';
        snap(
          L('low[u] = min(low[u], num[v]);'),
          `Cạnh ${u} → ${v}: đỉnh ${v} đã thăm và vẫn còn trong stack, tức cùng SCC đang dựng. ` +
            `Cập nhật low[${u}] = min(${old}, num[${v}] = ${num[v]}) = ${low[u]}.`,
          [u],
        );
        if (++onStackEdges === 3) {
          attachPredict(
            steps,
            `Trong \`dfs(${u})\`, xét cạnh ${u} → ${v}. Sau bước này \`low[${u}]\` bằng mấy?`,
            String(low[u]),
            [String(old), String(num[u] - 1), '1'],
            0,
            `${v} đã thăm và còn trong stack nên low[${u}] = min(${old}, num[${v}] = ${num[v]}) = ${low[u]}.`,
          );
        }
        edgeSt[id] = prev;
      } else {
        snap(
          L('} else if (onStack[v])'),
          `Cạnh ${u} → ${v}: đỉnh ${v} đã thuộc SCC ${comp[v]} và không còn trong stack nên bỏ qua.`,
        );
      }
    }
    vars = { u: String(u) };
    if (low[u] !== num[u]) {
      nodeSt[String(u)] = 'visited';
      snap(
        L('if (low[u] == num[u])'),
        `low[${u}] = ${low[u]} ≠ num[${u}] = ${num[u]}: đỉnh ${u} nối được về đỉnh thăm sớm hơn ` +
          `nên không phải gốc SCC. Đỉnh ${u} vẫn nằm trong stack.`,
      );
      if (++nonRootCount === 2) {
        const [yes, no] = rootChoices(u);
        attachPredict(
          steps,
          `\`dfs(${u})\` đã xét hết cạnh ra. Bước kế tiếp với đỉnh ${u} là gì?`,
          no,
          [yes],
          0,
          `low[${u}] = ${low[u]} < num[${u}] = ${num[u]}: ${u} còn đường về đỉnh thăm sớm hơn, ` +
            'nên SCC của nó chưa khép lại.',
        );
      }
      return;
    }
    nComp++;
    nodeSt[String(u)] = 'highlight';
    snap(
      L('nComp++;'),
      `low[${u}] = num[${u}] = ${num[u]} nên đỉnh ${u} là gốc của SCC ${nComp}. ` +
        `Lấy các đỉnh khỏi stack cho tới khi gặp ${u}.`,
    );
    if (++rootCount === 1) {
      // Gốc đầu tiên quá hiển nhiên: hỏi số đỉnh vòng do-while sẽ lấy khỏi stack.
      const upto = st.slice(st.lastIndexOf(u)).reverse();
      attachPredict(
        steps,
        `Vừa xác định ${u} là gốc SCC, stack đang là [${st.join(', ')}] (đỉnh ở cuối). ` +
          'Vòng do-while lấy những đỉnh nào khỏi stack?',
        `Lấy ${upto.length} đỉnh: ${upto.join(', ')} (dừng khi gặp gốc ${u})`,
        [
          `Không lấy đỉnh nào: gốc ${u} vẫn ở lại stack`,
          `Lấy ${upto.length + 1} đỉnh, thừa ra một đỉnh dưới gốc ${u}`,
        ],
        1,
        `Vòng do-while pop từ đỉnh stack và dừng ngay khi pop được ${u}, nên lấy đúng ` +
          `${upto.length} đỉnh: ${upto.join(', ')}.`,
      );
    }
    const members: number[] = [];
    let v: number;
    do {
      v = st.pop() as number;
      onStack[v] = false;
      comp[v] = nComp;
      members.push(v);
      nodeSt[String(v)] = 'done';
      vars = { u: String(u), v: String(v) };
      snap(L('comp[v] = nComp;'), `Lấy ${v} khỏi stack, gán comp[${v}] = ${nComp}.`);
      if (nComp === 2 && members.length === 1) {
        attachPredict(
          steps,
          `Bắt đầu tách SCC ${nComp} (gốc ${u}). Đỉnh nào được lấy khỏi stack đầu tiên?`,
          String(v),
          [String(u), String(st[st.length - 1] ?? u), String(st[0] ?? u)],
          2,
          'Vòng do-while lấy từ đỉnh stack (phần tử đẩy vào sau cùng) và dừng khi gặp gốc.',
        );
      }
    } while (v !== u);
    for (const [a, b] of RAW) {
      if (comp[a] === nComp && comp[b] === nComp) edgeSt[`${a}-${b}`] = 'highlight';
    }
    snap(
      L('} while (v != u);'),
      `Tách xong SCC ${nComp} = {${members.sort((x, y) => x - y).join(', ')}}: ` +
        'hai đỉnh bất kỳ trong nhóm đều đi được tới nhau.',
    );
  };

  snap(
    L('// main:'),
    sameGraph(data, SAMPLE)
      ? 'Đồ thị có hướng 8 đỉnh. Chạy Tarjan từ đỉnh 1 (mọi đỉnh đều đến được từ 1).'
      : `Đồ thị có hướng ${N} đỉnh. Hàm main gọi dfs lần lượt từ mỗi đỉnh chưa thăm, bắt đầu từ đỉnh 1.`,
  );
  for (let i = 1; i <= N; i++) {
    if (num[i]) continue;
    if (i > 1) {
      // Chỉ xảy ra với dữ liệu của em: còn đỉnh chưa tới được từ các đỉnh đã duyệt.
      vars = {};
      snap(L('// main:'), `Đỉnh ${i} chưa được thăm (num[${i}] = 0) nên main gọi tiếp dfs(${i}).`);
    }
    dfs(i);
  }
  vars = {};
  const groups: string[] = [];
  for (let k = 1; k <= nComp; k++) {
    const g: number[] = [];
    for (let v = 1; v <= N; v++) if (comp[v] === k) g.push(v);
    groups.push(`SCC ${k} = {${g.join(', ')}}`);
  }
  snap(
    L('// main:'),
    `Có ${nComp} thành phần liên thông mạnh: ${groups.join('; ')}. ` +
      'Tarjan tách SCC theo thứ tự topo ngược (SCC nằm cuối được tách trước).',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'scc',
  title: 'Thành phần liên thông mạnh (Tarjan)',
  code,
  graph: SAMPLE_GRAPH,
  graphFor,
  input: {
    fields: [nodeCountField(SAMPLE.n), edgeListField({ sample: SAMPLE.edges, directed: true })],
    check: (v) =>
      graphIssues(v, {
        directed: true,
        source: false,
        loopWhy:
          'Hình vẽ không thể hiện được khuyên, và khuyên không làm đổi các thành phần liên thông mạnh',
      }),
  },
  legend: [
    { kind: 'node', state: 'active', label: 'Đỉnh đang xét' },
    { kind: 'node', state: 'frontier', label: 'Đang chờ trên call stack' },
    { kind: 'node', state: 'visited', label: 'Đã duyệt, còn trong stack Tarjan' },
    { kind: 'node', state: 'highlight', label: 'Gốc SCC vừa tìm thấy' },
    { kind: 'node', state: 'done', label: 'Đã xếp vào SCC' },
    { kind: 'edge', state: 'tree', label: 'Cạnh cây DFS' },
    { kind: 'edge', state: 'active', label: 'Cạnh tới đỉnh còn trong stack' },
    { kind: 'edge', state: 'highlight', label: 'Cạnh bên trong một SCC' },
  ],
  buildTrace,
};

export default viz;
