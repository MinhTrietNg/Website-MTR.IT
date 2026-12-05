import { inputInt, inputList } from '../customInput';
import type {
  AlgorithmVisualization,
  CellState,
  EdgeState,
  NodeState,
  StructureView,
  TraceStep,
  VizEdge,
  VizGraph,
  VizInputIssue,
  VizInputSpec,
  VizInputValues,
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

/**
 * Gắn câu hỏi đoán bước kế vào `step`: lọc lựa chọn trùng, chèn đáp án đúng
 * ở vị trí `slot` (lấy dư). Bỏ qua nếu không còn đủ hai lựa chọn.
 */
function askNext(
  step: TraceStep,
  prompt: string,
  correct: string,
  wrong: string[],
  slot: number,
  explain: string,
): void {
  const choices = [...new Set(wrong)].filter((w) => w !== correct).slice(0, 3);
  if (choices.length === 0) return;
  choices.splice(slot % (choices.length + 1), 0, correct);
  step.predict = { prompt, choices, answer: choices.indexOf(correct), explain };
}

/** Dữ liệu mẫu, ở dạng học sinh nhập: mảng a[0..n-1], truy vấn [u, v], phép gán a[pos] = val. */
const SAMPLE = { a: [3, 1, 4, 1, 5, 9, 2, 6], u: 2, v: 6, pos: 5, val: 1 };
/** Số phần tử tối đa: cây 8 lá còn đọc rõ nhãn đoạn và badge ở màn 360px. */
const N_MAX = 8;

/** Dữ liệu của lượt chạy: dữ liệu của em, hoặc dữ liệu mẫu khi không truyền `input`. */
function dataOf(input?: VizInputValues) {
  return {
    a: inputList(input, 'a', SAMPLE.a),
    u: inputInt(input, 'u', SAMPLE.u),
    v: inputInt(input, 'v', SAMPLE.v),
    pos: inputInt(input, 'pos', SAMPLE.pos),
    val: inputInt(input, 'val', SAMPLE.val),
  };
}

/**
 * Hình cây của mảng n phần tử: đoạn [l, r] của từng nút (theo đúng cách chia của
 * build), danh sách id nút và cảnh vẽ. Lá cách đều trên x 6..94, nút trong nằm
 * giữa đoạn lá nó quản lý, mỗi tầng cách nhau 16 đơn vị.
 */
function shapeOf(N: number) {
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
  return { SEG, IDS, edges, graph };
}

const graph = shapeOf(SAMPLE.a.length).graph;

/** Code với dữ liệu của em: chỉ hai dòng main đổi, số dòng giữ nguyên. */
function codeFor(input: VizInputValues): string {
  const d = dataOf(input);
  const hi = d.a.length - 1;
  return code
    .replace(
      '// main: build(1, 0, 7); get(1, 0, 7, 2, 6);',
      `// main: build(1, 0, ${hi}); get(1, 0, ${hi}, ${d.u}, ${d.v});`,
    )
    .replace(
      '//       update(1, 0, 7, 5, 1); get(1, 0, 7, 2, 6);',
      `//       update(1, 0, ${hi}, ${d.pos}, ${d.val}); get(1, 0, ${hi}, ${d.u}, ${d.v});`,
    );
}

/** Một ô chỉ số 0..n-1 của "Dữ liệu của em". */
const indexField = (id: string, label: string, sample: number, hint: string) => ({
  id,
  label,
  kind: 'int' as const,
  default: sample,
  min: 0,
  max: N_MAX - 1,
  rangeWhy: `vì mảng a đánh số từ 0 và có nhiều nhất ${N_MAX} phần tử`,
  hint,
});

const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Mảng a (a[0] đến a[n-1])',
      kind: 'int-list',
      default: SAMPLE.a,
      min: -9,
      max: 20,
      rangeWhy: 'để nhãn t=... cạnh mỗi nút còn đọc được trên điện thoại',
      minLength: 2,
      maxLength: N_MAX,
      lengthWhy: `vì cây ${N_MAX} lá đã kín bề ngang màn hình điện thoại`,
      hint: `2 đến ${N_MAX} số từ -9 đến 20; n là số phần tử em nhập.`,
    },
    indexField('u', 'Truy vấn tổng: u (đầu đoạn)', SAMPLE.u, 'get trả về a[u] + ... + a[v], cần u ≤ v.'),
    indexField('v', 'Truy vấn tổng: v (cuối đoạn)', SAMPLE.v, 'Cần v ≤ n - 1.'),
    indexField('pos', 'Cập nhật: vị trí pos', SAMPLE.pos, 'update gán a[pos] = val, cần pos ≤ n - 1.'),
    {
      id: 'val',
      label: 'Cập nhật: giá trị mới val',
      kind: 'int',
      default: SAMPLE.val,
      min: -9,
      max: 20,
      rangeWhy: 'để nhãn t=... cạnh mỗi nút còn đọc được trên điện thoại',
    },
  ],
  check: (v) => {
    const issues: VizInputIssue[] = [];
    const n = Array.isArray(v.a) ? v.a.length : undefined;
    const what: Record<string, string> = { v: 'Cuối đoạn v', pos: 'Vị trí pos' };
    for (const id of ['v', 'pos']) {
      const x = v[id];
      if (n !== undefined && typeof x === 'number' && x > n - 1) {
        issues.push({
          field: id,
          message:
            `${what[id]} = ${x} không có trong mảng: a em nhập có n = ${n} phần tử, ` +
            `đánh số từ 0 đến ${n - 1}.`,
        });
      }
    }
    if (typeof v.u === 'number' && typeof v.v === 'number' && v.u > v.v) {
      issues.push({
        field: 'u',
        message: `u phải ≤ v để đoạn [u, v] có ít nhất một phần tử; đang có u = ${v.u} > v = ${v.v}.`,
      });
    }
    if (Array.isArray(v.a) && typeof v.pos === 'number' && v.a[v.pos] === v.val) {
      issues.push({
        field: 'val',
        message:
          `a[${v.pos}] đang bằng ${v.val} rồi, gán lại cùng giá trị thì không nút nào đổi; ` +
          'hãy chọn giá trị khác để thấy các nút được tính lại.',
      });
    }
    return issues;
  },
};

function buildTrace(input?: VizInputValues): TraceStep[] {
  const data = dataOf(input);
  const N = data.a.length;
  const { SEG, IDS, edges } = shapeOf(N);
  const Q: [number, number] = [data.u, data.v];
  const UPD: [number, number] = [data.pos, data.val];
  const segText = (id: number): string => `[${SEG[id][0]}, ${SEG[id][1]}]`;
  const steps: TraceStep[] = [];
  const a = data.a.slice();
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
        caption: inQuery ? `Đoạn truy vấn [${Q[0]}, ${Q[1]}]` : `Mảng gốc a[0..${N - 1}]`,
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
    `Mảng a có ${N} phần tử. Nút 1 quản lý cả đoạn [0, ${N - 1}]. Nút id chia đôi đoạn của nó cho hai con: 2 × id giữ nửa trái, 2 × id + 1 giữ nửa phải. Các nút xám chưa được tính.`,
  );
  build(1);
  vars = {};
  snap(
    L('build(2 * id + 1, m + 1, r);'),
    `Xây xong ${IDS.length} nút trong O(n), vì mỗi nút được tính đúng một lần. Gốc t[1] = ${t[1]} là tổng cả mảng.`,
  );

  // get: trả về tổng phần giao của đoạn nút với [u, v].
  // Điểm dừng ở lời gọi get thứ 4, 7, 9: ba trường hợp ngoài / trọn / giao một phần.
  let getCalls = 0;
  const askGet = (id: number): void => {
    if (getCalls !== 4 && getCalls !== 7 && getCalls !== 9) return;
    const [l, r] = SEG[id];
    const [u, v] = Q;
    const out = 'Trả về 0 (nằm ngoài)';
    const take = `Lấy luôn t[${id}] = ${t[id]}`;
    const half = 'Chia đôi, hỏi cả hai con';
    const kind = v < l || r < u ? out : u <= l && r <= v ? take : half;
    if (kind === take && 2 * id + 1 in t) {
      // Cùng bước lấy trọn, hỏi khía cạnh khác: giá trị `get` trả về cho nút cha.
      const wrong = [String(t[2 * id]), String(t[2 * id + 1]), '0'].filter(
        (w) => w !== String(t[id]),
      );
      askNext(
        steps[steps.length - 1],
        `Nút ${id} ${segText(id)} nằm trọn trong [${u}, ${v}]. ` +
          'Lời gọi `get` này trả về giá trị nào cho lời gọi cha?',
        String(t[id]),
        [...new Set(wrong)],
        getCalls,
        `Nằm trọn nên \`get\` trả về đúng t[${id}] = ${t[id]}, không cộng thêm gì và không xuống hai con.`,
      );
      return;
    }
    askNext(
      steps[steps.length - 1],
      `Bước kế thăm nút ${id} ${segText(id)}, đoạn truy vấn là [${u}, ${v}]. ` +
        'Hàm `get` làm gì?',
      kind,
      [out, take, half],
      getCalls,
      kind === out
        ? `${segText(id)} không giao [${u}, ${v}] nên trả về 0, khỏi đi xuống.`
        : kind === take
          ? `${segText(id)} nằm trọn trong [${u}, ${v}] nên dùng luôn t[${id}].`
          : `${segText(id)} chỉ giao một phần với [${u}, ${v}] nên phải chia đôi.`,
    );
  };
  const get = (id: number, show: boolean): number => {
    const [l, r] = SEG[id];
    const [u, v] = Q;
    if (show) getCalls += 1;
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
        askGet(id);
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
        askGet(id);
      }
      res = t[id];
    } else {
      split.add(id);
      if (show) {
        snap(
          [L('return get(2 * id'), L('+ get(2 * id + 1')],
          `Đoạn ${segText(id)} chỉ giao một phần với [${u}, ${v}] nên phải hỏi cả hai con: nút ${2 * id} ${segText(2 * id)} và nút ${2 * id + 1} ${segText(2 * id + 1)}.`,
        );
        askGet(id);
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
    `get(1, 0, ${N - 1}, ${Q[0]}, ${Q[1]}) = ${ans1}, ghép từ ${[...taken].map((id) => `nút ${id} ${segText(id)}`).join(', ')}. Chỉ phải thăm ${taken.size + outside.size + split.size} trên ${IDS.length} nút.`,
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
      // Điểm dừng: nút ở tầng 2 trên đường cập nhật (nhiễu: nhánh kia, cả hai).
      if (id === 3 || id === 2) {
        const down = goLeft ? 2 * id : 2 * id + 1;
        const other = goLeft ? 2 * id + 1 : 2 * id;
        askNext(
          steps[steps.length - 1],
          `\`update\` tới nút ${id} ${segText(id)}, \`pos = ${pos}\`. ` +
            'Đi xuống nút nào?',
          `Nút ${down}`,
          [`Nút ${other}`, `Cả nút ${2 * id} và nút ${2 * id + 1}`],
          1,
          `m = (${l} + ${r}) / 2 = ${m}; pos = ${pos} ${goLeft ? '≤' : '>'} ${m} nên ` +
            `vị trí ${pos} nằm ở nửa ${goLeft ? 'trái' : 'phải'}. Nhánh kia không đổi.`,
        );
      }
      update(goLeft ? 2 * id : 2 * id + 1);
      const before = t[id];
      t[id] = t[2 * id] + t[2 * id + 1];
      vars = { id: String(id), l: String(l), r: String(r), pos: String(pos), val: String(val) };
      snap(
        L('// tính lại'),
        `Con của nút ${id} vừa đổi nên tính lại t[${id}] = ${t[2 * id]} + ${t[2 * id + 1]} = ${t[id]} (giá trị cũ là ${before}).`,
      );
      // Điểm dừng: tính lại gốc (nhiễu: giữ giá trị cũ, chỉ lấy một con).
      if (id === 1) {
        askNext(
          steps[steps.length - 1],
          `Tính lại gốc: \`t[1] = t[2] + t[3]\`, trước đó \`t[1] = ${before}\`. ` +
            '`t[1]` mới bằng mấy?',
          String(t[id]),
          [String(before), String(t[2 * id + 1]), String(t[2 * id])],
          2,
          `t[2] = ${t[2 * id]} và t[3] = ${t[2 * id + 1]} (vừa tính lại) đều ghi trên ` +
            `badge, cộng lại được ${t[id]}.`,
        );
      }
    }
    stack.pop();
  };
  snap(
    L('//       update'),
    `Gán a[${pos}] = ${val} (đang là ${old}). Chỉ các nút có đoạn chứa vị trí ${pos} bị ảnh hưởng, tức một đường từ gốc xuống lá.`,
  );
  update(1);
  vars = {};
  // Số nút trên đường gốc - lá chứa pos (bằng số tầng cây ở đường đó).
  let pathLen = 0;
  for (const id of IDS) if (SEG[id][0] <= pos && pos <= SEG[id][1]) pathLen += 1;
  snap(
    L('//       update'),
    `Cập nhật xong sau ${pathLen} tầng. Chỉ ${pathLen} nút trên đường từ gốc tới lá được tính lại, tức O(log n). Gốc giờ là t[1] = ${t[1]}.`,
  );

  // Hỏi lại cùng đoạn sau cập nhật (chạy nhanh, không tách bước).
  fn = 'get';
  inQuery = true;
  sum = 0;
  const ans2 = get(1, false);
  const brute2 = a.slice(Q[0], Q[1] + 1).reduce((s, x) => s + x, 0);
  if (ans2 !== brute2) throw new Error('sai tổng đoạn sau cập nhật');
  vars = { 'kết quả': String(ans2) };
  const changed = [...taken].filter((id) => SEG[id][0] <= pos && pos <= SEG[id][1]);
  snap(
    L('//       update'),
    changed.length > 0
      ? `Hỏi lại get(1, 0, ${N - 1}, ${Q[0]}, ${Q[1]}): vẫn ghép từ đúng các nút ấy nhưng t[${changed.join(', ')}] đã đổi, nên kết quả là ${[...taken].map((id) => t[id]).join(' + ')} = ${ans2} (trước đó ${ans1}).`
      : `Hỏi lại get(1, 0, ${N - 1}, ${Q[0]}, ${Q[1]}): vẫn ghép từ đúng các nút ấy, và vị trí ${pos} nằm ngoài đoạn nên không nút nào trong số đó đổi. Kết quả vẫn là ${ans2}.`,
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
  graphFor: (input) => shapeOf(dataOf(input).a.length).graph,
  input,
  codeFor,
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
