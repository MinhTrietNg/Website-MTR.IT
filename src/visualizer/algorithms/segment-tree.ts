import type {
  AlgorithmVisualization,
  CellState,
  EdgeState,
  NodeState,
  StructureView,
  TraceStep,
  VizEdge,
  VizGraph,
  VizNode,
} from '../types';

const code = [
  'int n, a[N], t[4 * N];   // t[id]: tổng đoạn mà nút id quản lý',
  '',
  'void build(int id, int l, int r) {',
  '    if (l == r) { t[id] = a[l]; return; }',
  '    int m = (l + r) / 2;',
  '    build(2 * id, l, m);',
  '    build(2 * id + 1, m + 1, r);',
  '    t[id] = t[2 * id] + t[2 * id + 1];   // gộp hai con',
  '}',
  '',
  'void update(int id, int l, int r, int pos, int val) {',
  '    if (l == r) { t[id] = val; return; }',
  '    int m = (l + r) / 2;',
  '    if (pos <= m) update(2 * id, l, m, pos, val);',
  '    else update(2 * id + 1, m + 1, r, pos, val);',
  '    t[id] = t[2 * id] + t[2 * id + 1];   // tính lại',
  '}',
  '',
  'int get(int id, int l, int r, int u, int v) {',
  '    if (v < l || r < u) return 0;          // nằm ngoài',
  '    if (u <= l && r <= v) return t[id];    // nằm trọn trong',
  '    int m = (l + r) / 2;',
  '    return get(2 * id, l, m, u, v)',
  '         + get(2 * id + 1, m + 1, r, u, v);',
  '}',
  '',
  '// main: build(1, 0, 7); get(1, 0, 7, 2, 6);',
  '//       update(1, 0, 7, 5, 1); get(1, 0, 7, 2, 6);',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const k = lines.findIndex((l) => l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};

const N = 8;
const A0 = [3, 1, 4, 1, 5, 9, 2, 6];
const Q: [number, number] = [2, 6];
const UPD: [number, number] = [5, 1];

// Đoạn [l, r] của từng nút, tính theo đúng cách chia của build.
const SEG: Record<number, [number, number]> = {};
const fillSeg = (id: number, l: number, r: number) => {
  SEG[id] = [l, r];
  if (l === r) return;
  const m = Math.floor((l + r) / 2);
  fillSeg(2 * id, l, m);
  fillSeg(2 * id + 1, m + 1, r);
};
fillSeg(1, 0, N - 1);
const IDS = Object.keys(SEG).map(Number).sort((x, y) => x - y);

const segLabel = (id: number): string => {
  const [l, r] = SEG[id];
  return l === r ? `[${l}]` : `${l}-${r}`;
};
const segText = (id: number): string => `[${SEG[id][0]}, ${SEG[id][1]}]`;

// Toạ độ: lá cách đều trên x 6..94, nút trong nằm giữa hai con.
const nodes: VizNode[] = IDS.map((id) => {
  const d = Math.floor(Math.log2(id));
  const [l, r] = SEG[id];
  const x = 6 + ((l + r) / 2) * (88 / (N - 1));
  return { id: String(id), label: segLabel(id), x: Math.round(x * 10) / 10, y: 8 + d * 16 };
});
const edges: VizEdge[] = IDS.filter((id) => id > 1).map((id) => ({
  id: `${id >> 1}-${id}`,
  from: String(id >> 1),
  to: String(id),
}));
const graph: VizGraph = { directed: false, nodes, edges };

function buildTrace(): TraceStep[] {
  const steps: TraceStep[] = [];
  const a = A0.slice();
  const t: Record<number, number> = {};
  const built = new Set<number>();
  const stack: number[] = []; // các lời gọi đang mở, phần tử cuối là lời gọi hiện tại
  let fn = 'build';
  let taken = new Set<number>();
  let outside = new Set<number>();
  let split = new Set<number>();
  let sum = 0;
  let inQuery = false;
  let changedPos = -1;
  let vars: Record<string, string> = {};

  const callText = (id: number): string => {
    const [l, r] = SEG[id];
    if (fn === 'get') return `get(${id}, ${l}, ${r}, ${Q[0]}, ${Q[1]})`;
    if (fn === 'update') return `update(${id}, ${l}, ${r}, ${UPD[0]}, ${UPD[1]})`;
    return `build(${id}, ${l}, ${r})`;
  };

  const snap = (line: number | number[], description: string) => {
    const ns: Record<string, NodeState> = {};
    const es: Record<string, EdgeState> = {};
    const badges: Record<string, string> = {};
    const cur = stack.length ? stack[stack.length - 1] : -1;
    for (const id of IDS) {
      let st: NodeState = built.has(id) ? 'default' : 'muted';
      if (inQuery) {
        if (outside.has(id)) st = 'muted';
        if (split.has(id)) st = 'visited';
        if (taken.has(id)) st = 'highlight';
      }
      if (stack.includes(id)) st = 'frontier';
      if (id === cur) st = 'active';
      ns[String(id)] = st;
      if (built.has(id)) badges[String(id)] = `t=${t[id]}`;
    }
    for (const e of edges) {
      const c = Number(e.to);
      let st: EdgeState = built.has(c) ? 'default' : 'muted';
      if (inQuery && outside.has(c)) st = 'rejected';
      if (stack.includes(c)) st = 'tree';
      es[e.id] = st;
    }
    // Hàng mảng a: tô đoạn truy vấn, phần đã lấy và đoạn của nút hiện tại.
    const cells = a.map((x) => ({ value: String(x), state: 'default' as CellState }));
    if (inQuery) {
      for (let k = Q[0]; k <= Q[1]; k++) cells[k].state = 'window';
      for (const id of taken) for (let k = SEG[id][0]; k <= SEG[id][1]; k++) cells[k].state = 'selected';
    }
    if (cur > 0 && !inQuery) {
      for (let k = SEG[cur][0]; k <= SEG[cur][1]; k++) cells[k].state = 'compare';
    }
    if (changedPos >= 0) cells[changedPos].state = 'swap';
    const structures: StructureView[] = [
      {
        kind: 'stack',
        title: 'Ngăn xếp đệ quy',
        items: stack.map((id, k) => ({
          label: callText(id),
          state: k === stack.length - 1 ? 'active' : 'default',
        })),
      },
    ];
    steps.push({
      line,
      description,
      nodes: ns,
      edges: es,
      badges,
      structures,
      variables: { ...vars },
      board: {
        rows: [{ label: 'a', cells }],
        colLabels: Array.from({ length: N }, (_, k) => String(k)),
        caption: inQuery ? `Đoạn truy vấn [${Q[0]}, ${Q[1]}]` : 'Mảng gốc a[0..7]',
      },
    });
  };

  // build: duyệt hậu thứ tự, nút cha tính sau hai con.
  const build = (id: number) => {
    const [l, r] = SEG[id];
    stack.push(id);
    vars = { id: String(id), l: String(l), r: String(r) };
    if (l === r) {
      t[id] = a[l];
      built.add(id);
      snap(
        L('if (l == r) { t[id] = a[l]'),
        `Nút ${id} là lá, quản lý đúng một phần tử a[${l}], nên t[${id}] = a[${l}] = ${a[l]}.`,
      );
    } else {
      build(2 * id);
      build(2 * id + 1);
      t[id] = t[2 * id] + t[2 * id + 1];
      built.add(id);
      vars = { id: String(id), l: String(l), r: String(r) };
      snap(
        L('// gộp hai con'),
        `Hai con của nút ${id} đã xong: t[${id}] = t[${2 * id}] + t[${2 * id + 1}] = ${t[2 * id]} + ${t[2 * id + 1]} = ${t[id]}, là tổng đoạn ${segText(id)}.`,
      );
    }
    stack.pop();
  };

  snap(
    L('int n, a[N]'),
    `Mảng a có ${N} phần tử. Nút 1 quản lý cả đoạn [0, 7]. Nút id chia đôi đoạn của nó cho hai con: 2 × id giữ nửa trái, 2 × id + 1 giữ nửa phải. Các nút xám chưa được tính.`,
  );
  build(1);
  vars = {};
  snap(
    L('build(2 * id + 1, m + 1, r);'),
    `Xây xong ${IDS.length} nút trong O(n), vì mỗi nút được tính đúng một lần. Gốc t[1] = ${t[1]} là tổng cả mảng.`,
  );

  // get: trả về tổng phần giao của đoạn nút với [u, v].
  const get = (id: number, show: boolean): number => {
    const [l, r] = SEG[id];
    const [u, v] = Q;
    stack.push(id);
    vars = { id: String(id), l: String(l), r: String(r), u: String(u), v: String(v), 'đã lấy': String(sum) };
    let res: number;
    if (v < l || r < u) {
      outside.add(id);
      if (show) {
        snap(
          L('if (v < l || r < u) return 0;'),
          `Đoạn ${segText(id)} không giao [${u}, ${v}] nên nút ${id} trả về 0, không cần đi xuống các con của nó.`,
        );
      }
      res = 0;
    } else if (u <= l && r <= v) {
      taken.add(id);
      sum += t[id];
      vars['đã lấy'] = String(sum);
      if (show) {
        snap(
          L('if (u <= l && r <= v) return t[id];'),
          `Đoạn ${segText(id)} nằm trọn trong [${u}, ${v}] nên lấy luôn t[${id}] = ${t[id]}, không đi xuống. Tổng đã lấy là ${sum}.`,
        );
      }
      res = t[id];
    } else {
      split.add(id);
      if (show) {
        snap(
          [L('return get(2 * id'), L('+ get(2 * id + 1')],
          `Đoạn ${segText(id)} chỉ giao một phần với [${u}, ${v}] nên phải hỏi cả hai con: nút ${2 * id} ${segText(2 * id)} và nút ${2 * id + 1} ${segText(2 * id + 1)}.`,
        );
      }
      const x = get(2 * id, show);
      const y = get(2 * id + 1, show);
      res = x + y;
      vars = { id: String(id), l: String(l), r: String(r), u: String(u), v: String(v), 'đã lấy': String(sum) };
      if (show) {
        snap(
          [L('return get(2 * id'), L('+ get(2 * id + 1')],
          `Nút ${id} nhận ${x} từ con trái và ${y} từ con phải, trả về ${x} + ${y} = ${res}.`,
        );
      }
    }
    stack.pop();
    return res;
  };

  fn = 'get';
  inQuery = true;
  snap(
    L('// main: build'),
    `Truy vấn tổng a[${Q[0]}..${Q[1]}], là vùng tô trên mảng. Cách làm: ghép đoạn [${Q[0]}, ${Q[1]}] từ ít nút nhất mà đoạn của mỗi nút nằm trọn bên trong.`,
  );
  const ans1 = get(1, true);
  const brute1 = a.slice(Q[0], Q[1] + 1).reduce((s, x) => s + x, 0);
  if (ans1 !== brute1) throw new Error('sai tổng đoạn');
  vars = { 'kết quả': String(ans1) };
  snap(
    L('// main: build'),
    `get(1, 0, 7, ${Q[0]}, ${Q[1]}) = ${ans1}, ghép từ ${[...taken].map((id) => `nút ${id} ${segText(id)}`).join(', ')}. Chỉ phải thăm ${taken.size + outside.size + split.size} trên ${IDS.length} nút.`,
  );
  const firstTaken = [...taken];

  // update: đi xuống lá chứa pos, rồi tính lại các nút trên đường về.
  fn = 'update';
  inQuery = false;
  taken = new Set<number>();
  outside = new Set<number>();
  split = new Set<number>();
  const [pos, val] = UPD;
  const old = a[pos];
  vars = { pos: String(pos), val: String(val) };
  const update = (id: number) => {
    const [l, r] = SEG[id];
    stack.push(id);
    vars = { id: String(id), l: String(l), r: String(r), pos: String(pos), val: String(val) };
    if (l === r) {
      a[pos] = val;
      changedPos = pos;
      t[id] = val;
      snap(
        L('if (l == r) { t[id] = val'),
        `Tới nút lá ${id} ứng với a[${pos}]: gán t[${id}] = ${val} (trước đó là ${old}).`,
      );
    } else {
      const m = Math.floor((l + r) / 2);
      const goLeft = pos <= m;
      snap(
        goLeft ? L('if (pos <= m) update') : L('else update('),
        `m = ${m}, pos = ${pos} ${goLeft ? `≤ ${m} nên a[${pos}] thuộc nửa trái, đi xuống nút ${2 * id}` : `> ${m} nên a[${pos}] thuộc nửa phải, đi xuống nút ${2 * id + 1}`}. Nhánh còn lại không chứa pos nên giữ nguyên.`,
      );
      update(goLeft ? 2 * id : 2 * id + 1);
      const before = t[id];
      t[id] = t[2 * id] + t[2 * id + 1];
      vars = { id: String(id), l: String(l), r: String(r), pos: String(pos), val: String(val) };
      snap(
        L('// tính lại'),
        `Con của nút ${id} vừa đổi nên tính lại t[${id}] = ${t[2 * id]} + ${t[2 * id + 1]} = ${t[id]} (giá trị cũ là ${before}).`,
      );
    }
    stack.pop();
  };
  snap(
    L('//       update'),
    `Gán a[${pos}] = ${val} (đang là ${old}). Chỉ các nút có đoạn chứa vị trí ${pos} bị ảnh hưởng, tức một đường từ gốc xuống lá.`,
  );
  update(1);
  vars = {};
  snap(
    L('//       update'),
    `Cập nhật xong sau ${Math.log2(IDS.length + 1)} tầng. Chỉ ${Math.log2(IDS.length + 1)} nút trên đường từ gốc tới lá được tính lại, tức O(log n). Gốc giờ là t[1] = ${t[1]}.`,
  );

  // Hỏi lại cùng đoạn sau cập nhật (chạy nhanh, không tách bước).
  fn = 'get';
  inQuery = true;
  sum = 0;
  const ans2 = get(1, false);
  const brute2 = a.slice(Q[0], Q[1] + 1).reduce((s, x) => s + x, 0);
  if (ans2 !== brute2) throw new Error('sai tổng đoạn sau cập nhật');
  vars = { 'kết quả': String(ans2) };
  snap(
    L('//       update'),
    `Hỏi lại get(1, 0, 7, ${Q[0]}, ${Q[1]}): vẫn ghép từ đúng các nút ấy nhưng t[${[...taken].filter((id) => SEG[id][0] <= pos && pos <= SEG[id][1]).join(', ')}] đã đổi, nên kết quả là ${[...taken].map((id) => t[id]).join(' + ')} = ${ans2} (trước đó ${ans1}).`,
  );

  snap(
    L('int get(int id'),
    `Tổng a[${Q[0]}..${Q[1]}] ban đầu là ${ans1}, sau khi gán a[${pos}] = ${val} thì bằng ${ans2}. Truy vấn ghép từ ${firstTaken.length} nút nằm trọn trong đoạn, cập nhật đi một đường từ gốc tới lá, nên cả hai đều O(log n).`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'segment-tree',
  title: 'Cây phân đoạn (segment tree) cơ bản',
  code,
  stage: 'graph',
  graph,
  legend: [
    { kind: 'node', state: 'active', label: 'Lời gọi đang chạy' },
    { kind: 'node', state: 'frontier', label: 'Đang chờ con trả về' },
    { kind: 'node', state: 'highlight', label: 'Lấy trọn vào đáp án' },
    { kind: 'node', state: 'visited', label: 'Giao một phần, đã chia đôi' },
    { kind: 'node', state: 'muted', label: 'Chưa xây hoặc nằm ngoài đoạn' },
    { kind: 'edge', state: 'tree', label: 'Đường gọi đệ quy' },
    { kind: 'edge', state: 'rejected', label: 'Nhánh bị cắt' },
  ],
  buildTrace,
};

export default viz;
