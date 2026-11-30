import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  TraceStep,
  VizEdge,
} from '../types';

const code = [
  'const int N = 100005;',
  'int par[N], sz[N];',
  '',
  'void init(int n) {',
  '    for (int i = 1; i <= n; i++) {',
  '        par[i] = i;',
  '        sz[i] = 1;',
  '    }',
  '}',
  '',
  'int find(int x) {',
  '    if (par[x] == x) return x;',
  '    return par[x] = find(par[x]); // nén đường',
  '}',
  '',
  'bool unite(int a, int b) {',
  '    a = find(a);',
  '    b = find(b);',
  '    if (a == b) return false;',
  '    if (sz[a] < sz[b]) swap(a, b);',
  '    par[b] = a;',
  '    sz[a] += sz[b];',
  '    return true;',
  '}',
  '',
  'int main() {',
  '    init(8);',
  '    unite(1, 2); unite(3, 4); unite(1, 3);',
  '    unite(5, 6); unite(7, 8); unite(5, 7);',
  '    unite(4, 8);',
  '    find(8);',
  '    unite(2, 7);',
  '}',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const i = lines.findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(needle);
  return i + 1;
};

const N = 8;

// Mọi cạnh con -> cha có thể xuất hiện trong kịch bản.
const EDGE_LIST: [number, number][] = [
  [2, 1], [4, 3], [3, 1], [6, 5], [8, 7], [7, 5],
  [4, 1], [8, 5], [5, 1], [8, 1], [7, 1],
];
const edges: VizEdge[] = EDGE_LIST.map(([u, v]) => ({
  id: `${u}-${v}`,
  from: String(u),
  to: String(v),
}));

type Op = { kind: 'unite'; a: number; b: number } | { kind: 'find'; x: number };
const OPS: Op[] = [
  { kind: 'unite', a: 1, b: 2 },
  { kind: 'unite', a: 3, b: 4 },
  { kind: 'unite', a: 1, b: 3 },
  { kind: 'unite', a: 5, b: 6 },
  { kind: 'unite', a: 7, b: 8 },
  { kind: 'unite', a: 5, b: 7 },
  { kind: 'unite', a: 4, b: 8 },
  { kind: 'find', x: 8 },
  { kind: 'unite', a: 2, b: 7 },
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
  let compressions = 0; // số lần nén đường đã chụp
  let merges = 0; // số phép unite gộp hai tập khác nhau
  const par: number[] = Array.from({ length: N + 1 }, (_, i) => i);
  const sz: number[] = Array<number>(N + 1).fill(1);
  let hlNodes: Record<string, NodeState> = {};
  let hlEdges: Record<string, EdgeState> = {};
  let vars: Record<string, string> = {};
  const edgeIds = new Set(edges.map((e) => e.id));

  const snap = (line: number, description: string, changed: number[] = []) => {
    const es: Record<string, EdgeState> = {};
    for (const e of edges) es[e.id] = 'muted';
    for (let v = 1; v <= N; v++) {
      if (par[v] !== v) {
        const id = `${v}-${par[v]}`;
        if (!edgeIds.has(id)) throw new Error(`thiếu cạnh ${id}`);
        es[id] = 'default';
      }
    }
    Object.assign(es, hlEdges);
    const ns: Record<string, NodeState> = {};
    const badges: Record<string, string> = {};
    for (let v = 1; v <= N; v++) {
      ns[String(v)] = 'default';
      if (par[v] === v) badges[String(v)] = `gốc, sz=${sz[v]}`;
    }
    Object.assign(ns, hlNodes);
    const idx = Array.from({ length: N }, (_, i) => i + 1);
    steps.push({
      line,
      description,
      nodes: ns,
      edges: es,
      badges,
      structures: [
        {
          kind: 'array',
          title: 'par[]',
          items: idx.map((i) => ({
            label: String(i),
            value: String(par[i]),
            state: changed.includes(i) ? 'new' : 'default',
          })),
        },
        {
          kind: 'array',
          title: 'sz[] (chỉ có nghĩa ở gốc)',
          items: idx.map((i) => ({
            label: String(i),
            value: String(sz[i]),
            state: par[i] === i ? 'active' : 'default',
          })),
        },
      ],
      variables: { ...vars },
    });
  };

  const find = (x: number): number => {
    hlNodes[x] = 'active';
    vars = { ...vars, x: String(x) };
    if (par[x] === x) {
      hlNodes[x] = 'highlight';
      snap(L('if (par[x] == x)'), `par[${x}] = ${x} nên ${x} là gốc của tập, find trả về ${x}.`);
      return x;
    }
    hlEdges[`${x}-${par[x]}`] = 'active';
    snap(
      L('if (par[x] == x)'),
      `par[${x}] = ${par[x]} ≠ ${x} nên ${x} chưa phải gốc. Đi tiếp lên cha ${par[x]}.`,
    );
    const r = find(par[x]);
    const old = par[x];
    vars = { ...vars, x: String(x) };
    if (old !== r) {
      par[x] = r;
      hlEdges[`${x}-${old}`] = 'rejected';
      hlEdges[`${x}-${r}`] = 'highlight';
      snap(
        L('return par[x] = find'),
        `Nén đường: gán par[${x}] = ${r}, trước đó là ${old}. Cạnh ${x} → ${old} được thay ` +
          `bằng ${x} → ${r}, nên lần sau find(${x}) chỉ cần một bước.`,
        [x],
      );
      // Câu hỏi ở lần nén đường thứ 1 và 3.
      compressions++;
      if (compressions === 1 || compressions === 3) {
        attachPredict(
          steps,
          `\`find(${old})\` vừa trả về gốc. Dòng \`return par[x] = find(par[x])\` gán \`par[${x}]\` bằng bao nhiêu?`,
          String(r),
          [String(old), String(x)],
          compressions === 1 ? 1 : 0,
          `Lời gọi đệ quy trả về gốc ${r} của cả cây, nên ${x} được trỏ thẳng tới gốc thay vì cha cũ ${old}.`,
        );
      }
      delete hlEdges[`${x}-${old}`];
      hlEdges[`${x}-${r}`] = 'active';
    }
    // Nếu cha của x đã là gốc thì phép gán không đổi gì, bỏ qua bước này.
    hlNodes[x] = 'visited';
    return r;
  };

  const clearHl = () => {
    hlNodes = {};
    hlEdges = {};
  };

  for (let v = 1; v <= N; v++) {
    par[v] = v;
    sz[v] = 1;
  }
  vars = { n: String(N) };
  snap(
    L('init(8);'),
    'Khởi tạo: mỗi đỉnh là một tập riêng, par[i] = i và sz[i] = 1. Rừng gồm 8 cây một đỉnh.',
    Array.from({ length: N }, (_, i) => i + 1),
  );

  for (const op of OPS) {
    clearHl();
    if (op.kind === 'find') {
      const opLine = L(`    find(${op.x});`);
      vars = { 'thao tác': `find(${op.x})` };
      snap(opLine, `Gọi find(${op.x}) để xem nén đường làm gì trên một đường đi dài.`);
      const r = find(op.x);
      hlNodes = { [String(r)]: 'highlight' };
      hlEdges = {};
      snap(L('    find(8);'), `find(${op.x}) = ${r}. Mọi đỉnh trên đường đi giờ trỏ thẳng về gốc ${r}.`);
      continue;
    }
    const { a, b } = op;
    const opLine = L(`unite(${a}, ${b})`);
    vars = { 'thao tác': `unite(${a}, ${b})`, a: String(a), b: String(b) };
    snap(opLine, `Gọi unite(${a}, ${b}): tìm gốc của hai tập chứa ${a} và ${b}.`);
    const ra = find(a);
    vars = { ...vars, a: String(ra) };
    hlNodes = { [String(ra)]: 'highlight' };
    hlEdges = {};
    snap(L('a = find(a);'), `a = find(${a}) = ${ra}.`);
    const rb = find(b);
    vars = { ...vars, b: String(rb) };
    hlNodes = { [String(ra)]: 'highlight', [String(rb)]: 'highlight' };
    hlEdges = {};
    snap(L('b = find(b);'), `b = find(${b}) = ${rb}.`);
    if (ra === rb) {
      snap(
        L('if (a == b) return false;'),
        `Hai gốc trùng nhau (đều là ${ra}), tức ${a} và ${b} đã cùng một tập, nên unite trả về false.`,
      );
      // Câu hỏi khi hai đỉnh đã cùng tập: tránh để mọi câu gộp đều rơi vào sz bằng nhau.
      attachPredict(
        steps,
        `\`find(${a})\` = ${ra} và \`find(${b})\` = ${rb}. \`unite(${a}, ${b})\` làm gì tiếp?`,
        'Trả về false, không gộp gì',
        [`Gán par[${rb}] = ${ra} rồi cộng sz[${ra}]`, `Gắn gốc ${ra} vào ${b}`],
        1,
        `Cùng gốc nghĩa là ${a} và ${b} đã chung một tập. Nếu không dừng, sz[${ra}] bị cộng gấp đôi.`,
      );
      continue;
    }
    let x = ra;
    let y = rb;
    // Câu hỏi ở lần gộp thật thứ 3: gốc nào làm cha? Mọi phép gộp của dữ liệu
    // này đều có sz bằng nhau, nên chỉ hỏi một lần để không lặp cùng đáp án.
    merges++;
    const askMerge = merges === 3;
    const big = sz[ra] < sz[rb] ? rb : ra;
    const small = big === ra ? rb : ra;
    const mergeQ = () => {
      if (!askMerge) return;
      attachPredict(
        steps,
        `Gốc a = ${ra} (sz = ${sz[ra]}), gốc b = ${rb} (sz = ${sz[rb]}). Sau phép gộp, gốc nào làm cha?`,
        `Gốc ${big} làm cha của ${small}`,
        [`Gốc ${small} làm cha của ${big}`],
        merges === 5 ? 0 : 1,
        sz[ra] === sz[rb]
          ? `sz bằng nhau nên điều kiện \`sz[a] < sz[b]\` sai, không đổi chỗ: b = ${rb} gắn vào a = ${ra}.`
          : `Gộp theo kích thước: gốc của tập lớn hơn (${big}) làm cha để cây không cao thêm.`,
      );
    };
    if (sz[x] < sz[y]) {
      [x, y] = [y, x];
      vars = { ...vars, a: String(x), b: String(y) };
      snap(
        L('if (sz[a] < sz[b])'),
        `sz[${y}] = ${sz[y]} < sz[${x}] = ${sz[x]} nên đổi chỗ a và b: gốc ${x} của tập lớn hơn sẽ làm cha.`,
      );
      mergeQ();
    } else {
      snap(
        L('if (sz[a] < sz[b])'),
        `sz[${x}] = ${sz[x]} ≥ sz[${y}] = ${sz[y]} nên giữ nguyên. Cây gốc ${y} không lớn hơn nên ` +
          `được gắn vào gốc ${x}, nhờ đó chiều cao cây tăng chậm.`,
      );
      mergeQ();
    }
    par[y] = x;
    hlEdges = { [`${y}-${x}`]: 'highlight' };
    snap(L('par[b] = a;'), `par[${y}] = ${x}: gốc ${y} trở thành con của gốc ${x}.`, [y]);
    sz[x] += sz[y];
    snap(L('sz[a] += sz[b];'), `sz[${x}] = ${sz[x]}: tập gốc ${x} giờ có ${sz[x]} phần tử.`, [x]);
  }

  clearHl();
  hlNodes = { '1': 'highlight' };
  vars = {};
  snap(
    L('unite(2, 7);'),
    'Kết thúc: cả 8 đỉnh thuộc cùng một tập gốc 1. Nhờ nén đường và gộp theo kích thước, ' +
      'cây thấp: mỗi đỉnh cách gốc tối đa 2 bước.',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'dsu',
  title: 'Disjoint Set Union (nén đường, gộp theo kích thước)',
  code,
  graph: {
    directed: true,
    nodes: [
      { id: '1', x: 50, y: 10 },
      { id: '2', x: 14, y: 32 },
      { id: '3', x: 30, y: 34 },
      { id: '4', x: 44, y: 58 },
      { id: '5', x: 72, y: 30 },
      { id: '6', x: 90, y: 26 },
      { id: '7', x: 62, y: 50 },
      { id: '8', x: 84, y: 60 },
    ],
    edges,
  },
  legend: [
    { kind: 'node', state: 'active', label: 'Đỉnh đang xét trong find' },
    { kind: 'node', state: 'highlight', label: 'Gốc vừa tìm được' },
    { kind: 'edge', state: 'default', label: 'Cạnh con → cha' },
    { kind: 'edge', state: 'active', label: 'Đường đi lên gốc' },
    { kind: 'edge', state: 'highlight', label: 'Cạnh mới (khi gộp hoặc nén đường)' },
    { kind: 'edge', state: 'rejected', label: 'Cạnh cũ bị nén bỏ' },
  ],
  buildTrace,
};

export default viz;
