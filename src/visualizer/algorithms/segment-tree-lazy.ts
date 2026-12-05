import { inputInt, inputList } from '../customInput';
import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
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
  'int a[8]; long long st[32], lz[32];  // tổng đoạn, nhãn cộng chờ đẩy',
  'void build(int id, int l, int r) {',
  '    if (l == r) { st[id] = a[l]; return; }',
  '    int m = (l + r) / 2;',
  '    build(2 * id, l, m); build(2 * id + 1, m + 1, r);',
  '    st[id] = st[2 * id] + st[2 * id + 1];',
  '}',
  'void apply(int id, int l, int r, long long x) {  // cộng x cho cả đoạn',
  '    st[id] += x * (r - l + 1);',
  '    lz[id] += x;',
  '}',
  'void push(int id, int l, int r) {  // đẩy nhãn xuống hai con',
  '    if (lz[id] == 0) return;',
  '    int m = (l + r) / 2;',
  '    apply(2 * id, l, m, lz[id]);',
  '    apply(2 * id + 1, m + 1, r, lz[id]);',
  '    lz[id] = 0;',
  '}',
  'void update(int id, int l, int r, int u, int v, long long x) {',
  '    if (v < l || r < u) return;',
  '    if (u <= l && r <= v) { apply(id, l, r, x); return; }',
  '    push(id, l, r);',
  '    int m = (l + r) / 2;',
  '    update(2 * id, l, m, u, v, x);',
  '    update(2 * id + 1, m + 1, r, u, v, x);',
  '    st[id] = st[2 * id] + st[2 * id + 1];',
  '}',
  'long long get(int id, int l, int r, int u, int v) {',
  '    if (v < l || r < u) return 0;',
  '    if (u <= l && r <= v) return st[id];',
  '    push(id, l, r);',
  '    int m = (l + r) / 2;',
  '    return get(2 * id, l, m, u, v) + get(2 * id + 1, m + 1, r, u, v);',
  '}',
].join('\n');

const lines = code.split('\n');
/** Tìm số dòng (từ 1) chứa `needle`, bắt đầu từ chỉ số `from`. */
const L = (needle: string, from = 0): number => {
  const k = lines.findIndex((l, i) => i >= from && l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};
const UPD = L('void update');
const GET = L('long long get');

/**
 * Dữ liệu mẫu, ở dạng học sinh nhập: mảng a[0..n-1], phép cộng x vào đoạn
 * [u1, v1] rồi truy vấn tổng đoạn [u2, v2].
 */
const SAMPLE = { a: [5, 3, 7, 2, 6, 1, 4, 8], u1: 2, v1: 6, x: 2, u2: 3, v2: 5 };
/**
 * Số phần tử tối đa. Cảnh này chật nhất trong nhóm cây (nút nhỏ, badge "s=13 +2"
 * cạnh từng nút) nên giữ đúng cỡ của bài mẫu, không cho cây lớn hơn; giá trị nhỏ
 * (một chữ số) để badge không dài hơn badge của mẫu.
 */
const N_MAX = 8;

/** Dữ liệu của lượt chạy: dữ liệu của em, hoặc dữ liệu mẫu khi không truyền `input`. */
function dataOf(input?: VizInputValues) {
  return {
    a: inputList(input, 'a', SAMPLE.a),
    u1: inputInt(input, 'u1', SAMPLE.u1),
    v1: inputInt(input, 'v1', SAMPLE.v1),
    x: inputInt(input, 'x', SAMPLE.x),
    u2: inputInt(input, 'u2', SAMPLE.u2),
    v2: inputInt(input, 'v2', SAMPLE.v2),
  };
}

// Tầng sát nhau hơn để cây thấp, vẽ to hơn trong cảnh kép (cây + mảng).
const LEVEL_Y = [6, 15, 24, 33];

/**
 * Hình cây của mảng n phần tử (n ≤ 8 nên id nút ≤ 15 và cây có tối đa 4 tầng):
 * đoạn [l, r], độ sâu của từng nút, danh sách id và cảnh vẽ.
 */
function shapeOf(N: number) {
  const segL: number[] = Array<number>(16).fill(0);
  const segR: number[] = Array<number>(16).fill(0);
  const depthOf: number[] = Array<number>(16).fill(0);
  const IDS: number[] = [];
  (function mark(id: number, l: number, r: number, d: number): void {
    segL[id] = l;
    segR[id] = r;
    depthOf[id] = d;
    IDS.push(id);
    if (l === r) return;
    const m = Math.floor((l + r) / 2);
    mark(2 * id, l, m, d + 1);
    mark(2 * id + 1, m + 1, r, d + 1);
  })(1, 0, N - 1, 0);
  IDS.sort((p, q) => p - q);
  const nodes: VizNode[] = IDS.map((id) => {
    const l = segL[id];
    const r = segR[id];
    // Lá cách đều 16 đơn vị (đủ chỗ cho nhãn phụ); nút trong nằm giữa đoạn lá nó quản lý.
    const x = 8 + ((l + r) / 2) * 16;
    return { id: String(id), label: l === r ? `a[${l}]` : `${l}-${r}`, x, y: LEVEL_Y[depthOf[id]] };
  });
  const edges: VizEdge[] = IDS.filter((id) => id > 1).map((id) => {
    const p = Math.floor(id / 2);
    return { id: `${p}-${id}`, from: String(p), to: String(id) };
  });
  const graph: VizGraph = { directed: false, nodes, edges };
  return { segL, segR, depthOf, IDS, edges, graph };
}

const graph = shapeOf(SAMPLE.a.length).graph;
const eid = (c: number): string => `${Math.floor(c / 2)}-${c}`;

/** Một ô chỉ số 0..n-1 của "Dữ liệu của em". */
const indexField = (id: string, label: string, sample: number, hint?: string) => ({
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
      min: 0,
      max: 9,
      rangeWhy: 'vì badge "s=… +…" cạnh mỗi nút chỉ đủ chỗ khi mỗi phần tử có một chữ số',
      minLength: 2,
      maxLength: N_MAX,
      lengthWhy: `vì cây ${N_MAX} lá đã kín bề ngang màn hình điện thoại, thêm lá thì nhãn chồng lên nhau`,
      hint: `2 đến ${N_MAX} số từ 0 đến 9; n là số phần tử em nhập.`,
    },
    indexField('u1', 'Cộng đoạn: u', SAMPLE.u1, 'update cộng x cho a[u..v], cần u ≤ v ≤ n - 1.'),
    indexField('v1', 'Cộng đoạn: v', SAMPLE.v1),
    {
      id: 'x',
      label: 'Cộng đoạn: x',
      kind: 'int',
      default: SAMPLE.x,
      min: 1,
      max: 9,
      rangeWhy: 'vì nhãn lazy ghi dạng "+x" cạnh nút, cần là số dương một chữ số',
    },
    indexField('u2', 'Truy vấn tổng: u', SAMPLE.u2, 'get trả về a[u] + ... + a[v] sau phép cộng, cần u ≤ v ≤ n - 1.'),
    indexField('v2', 'Truy vấn tổng: v', SAMPLE.v2),
  ],
  check: (v) => {
    const issues: VizInputIssue[] = [];
    const n = Array.isArray(v.a) ? v.a.length : undefined;
    const pairs: [string, string, string][] = [
      ['u1', 'v1', 'Đoạn cộng'],
      ['u2', 'v2', 'Đoạn truy vấn'],
    ];
    for (const [uId, vId, what] of pairs) {
      const u = v[uId];
      const w = v[vId];
      if (n !== undefined && typeof w === 'number' && w > n - 1) {
        issues.push({
          field: vId,
          message: `${what} kết thúc ở v = ${w} nhưng a em nhập chỉ có n = ${n} phần tử, đánh số từ 0 đến ${n - 1}.`,
        });
      } else if (n !== undefined && typeof u === 'number' && u > n - 1) {
        issues.push({
          field: uId,
          message: `${what} bắt đầu ở u = ${u} nhưng a em nhập chỉ có n = ${n} phần tử, đánh số từ 0 đến ${n - 1}.`,
        });
      }
      if (typeof u === 'number' && typeof w === 'number' && u > w) {
        issues.push({
          field: uId,
          message: `u phải ≤ v để đoạn [u, v] có ít nhất một phần tử; đang có u = ${u} > v = ${w}.`,
        });
      }
    }
    return issues;
  },
};

/**
 * Gắn câu "đoán bước kế" vào bước vừa chụp (bước cuối của `steps`). Đáp án
 * đúng được chèn ở vị trí `pos` giữa các lựa chọn nhiễu đã lọc trùng. Bỏ qua
 * (trả về false) nếu đây là bước đầu, bước liền trước đã có câu hỏi, hoặc còn
 * dưới 2 lựa chọn.
 */
function attachPredict(
  steps: TraceStep[],
  prompt: string,
  correct: string,
  wrong: string[],
  pos: number,
  explain?: string,
): boolean {
  const k = steps.length - 1;
  if (k <= 0 || steps[k - 1].predict) return false;
  const choices = wrong
    .filter((w, i) => w !== correct && wrong.indexOf(w) === i)
    .slice(0, 3);
  choices.splice(Math.min(pos, choices.length), 0, correct);
  if (choices.length < 2) return false;
  steps[k].predict = { prompt, choices, answer: choices.indexOf(correct), explain };
  return true;
}

function buildTrace(input?: VizInputValues): TraceStep[] {
  const data = dataOf(input);
  const A0 = data.a;
  const N = A0.length;
  const { segL, segR, depthOf, IDS, edges } = shapeOf(N);
  const [UPD_U, UPD_V, UPD_X] = [data.u1, data.v1, data.x];
  const [Q_U, Q_V] = [data.u2, data.v2];
  const steps: TraceStep[] = [];
  // Đánh dấu sự kiện đã hỏi để chọn điểm dừng "đoán bước kế".
  let askedApply = false;
  let askedPartial = false;
  let askedPush = false;
  let askedGetFull = false;
  const st = Array<number>(32).fill(0);
  const lz = Array<number>(32).fill(0);
  const real = [...A0];
  const built = new Set<number>();
  let opNode: Record<string, NodeState> = {};
  let opEdge: Record<string, EdgeState> = {};
  let cur = 0;
  let vars: Record<string, string> = {};
  const calls: string[] = [];

  const snap = (line: number, description: string): void => {
    const ns: Record<string, NodeState> = {};
    const es: Record<string, EdgeState> = {};
    const badges: Record<string, string> = {};
    for (const id of IDS) {
      const k = String(id);
      let s: NodeState = built.has(id) ? 'default' : 'muted';
      if (opNode[k]) s = opNode[k];
      if (built.has(id) && lz[id] !== 0) s = 'highlight';
      if (id === cur) s = 'active';
      ns[k] = s;
      // Nhãn ngắn để lá cạnh nhau không chồng nhãn: "s=13 +2" nghĩa là st = 13, lz = 2.
      if (built.has(id)) badges[k] = lz[id] !== 0 ? `s=${st[id]} +${lz[id]}` : `s=${st[id]}`;
    }
    for (const e of edges) {
      const c = Number(e.to);
      es[e.id] = opEdge[e.id] ?? (built.has(c) ? 'default' : 'muted');
    }
    // Bảng: mảng thật và đoạn của thao tác đang chạy.
    const inNode = (i: number): boolean => cur > 0 && segL[cur] <= i && i <= segR[cur];
    const aCells: BoardCell[] = real.map((v, i) => ({
      value: String(v),
      state: inNode(i) ? 'window' : 'default',
    }));
    const pointers: BoardPointer[] = [];
    if (cur > 0) {
      if (segL[cur] === segR[cur]) pointers.push({ index: segL[cur], label: 'l=r' });
      else {
        pointers.push({ index: segL[cur], label: 'l' });
        pointers.push({ index: segR[cur], label: 'r' });
      }
    }
    // Phạm vi thao tác [u, v] có sẵn ở dải Biến; bảng chỉ giữ một hàng để cây được cao.
    const structures: StructureView[] = [
      {
        kind: 'stack',
        title: 'Ngăn xếp lời gọi đệ quy',
        items: calls.map((c, i) => ({
          label: c,
          state: i === calls.length - 1 ? ('active' as const) : ('default' as const),
        })),
      },
      {
        kind: 'array',
        title: 'lz[id] khác 0',
        items: IDS.filter((id) => lz[id] !== 0)
          .map((id) => ({ label: String(id), value: `+${lz[id]}` })),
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
        rows: [{ label: 'a', cells: aCells, pointers }],
        colLabels: Array.from({ length: N }, (_, i) => String(i)),
        caption: 'Tô: đoạn [l, r] của nút đang xét.',
      },
    });
  };

  const seg = (id: number): string => `[${segL[id]}, ${segR[id]}]`;

  // ---------- Giai đoạn 1: xây cây ----------
  const build = (id: number, l: number, r: number): void => {
    cur = id;
    vars = { id: String(id), l: String(l), r: String(r) };
    if (id > 1) opEdge[eid(id)] = 'tree';
    if (l === r) {
      st[id] = A0[l];
      built.add(id);
      snap(L('if (l == r)'), `Nút ${id} là lá quản lý đoạn ${seg(id)}: st[${id}] = a[${l}] = ${A0[l]}.`);
      return;
    }
    calls.push(`build(${id},${l},${r})`);
    const m = Math.floor((l + r) / 2);
    build(2 * id, l, m);
    build(2 * id + 1, m + 1, r);
    cur = id;
    vars = { id: String(id), l: String(l), r: String(r), m: String(m) };
    st[id] = st[2 * id] + st[2 * id + 1];
    built.add(id);
    calls.pop();
    snap(
      L('st[id] = st[2 * id]'),
      `Hai con của nút ${id} đã có tổng, nên đoạn ${seg(id)} có tổng ` +
        `st[${id}] = ${st[2 * id]} + ${st[2 * id + 1]} = ${st[id]}.`,
    );
  };

  snap(
    L('int a[8]'),
    `Mảng a = [${A0.join(', ')}]. Segment tree có ${N} lá, mỗi nút giữ tổng của một đoạn. ` +
      'Nút id có hai con 2 × id và 2 × id + 1. Mảng lz[id] giữ lượng cộng thêm chưa kịp đẩy xuống con. ' +
      'Bản này chỉ có cộng đoạn; bản có cả gán đoạn nằm ở tab Code mẫu.',
  );
  build(1, 0, N - 1);
  opEdge = {};
  cur = 0;
  vars = {};
  snap(L('st[id] = st[2 * id]'), `Xây xong cây: gốc st[1] = ${st[1]} là tổng cả mảng. Chưa có nhãn lazy nào.`);

  // ---------- Giai đoạn 2: cộng x vào đoạn [u, v] ----------
  opNode = {};
  opEdge = {};
  const update = (id: number, l: number, r: number, u: number, v: number, x: number): void => {
    cur = id;
    vars = { id: String(id), l: String(l), r: String(r), u: String(u), v: String(v), x: String(x) };
    if (id > 1) opEdge[eid(id)] = 'tree';
    calls.push(`update(${id},${l},${r})`);
    if (v < l || r < u) {
      opNode[String(id)] = 'muted';
      if (id > 1) opEdge[eid(id)] = 'rejected';
      snap(L('if (v < l', UPD), `Đoạn ${seg(id)} không giao [${u}, ${v}], không có phần tử nào cần cộng nên quay lui ngay.`);
      calls.pop();
      return;
    }
    if (u <= l && r <= v) {
      const before = st[id];
      st[id] += x * (r - l + 1);
      lz[id] += x;
      opNode[String(id)] = 'done';
      snap(
        L('if (u <= l', UPD),
        `Đoạn ${seg(id)} nằm trọn trong [${u}, ${v}]: cả ${r - l + 1} phần tử đều được cộng ${x}, ` +
          `nên st[${id}] = ${before} + ${x} × ${r - l + 1} = ${st[id]} và ghi nhãn lz[${id}] = ${lz[id]}. ` +
          (l === r
            ? 'Nút này là lá nên nhãn không bao giờ phải đẩy tiếp.'
            : 'Dừng ở đây, không đi xuống các con, nhờ vậy tiết kiệm thời gian.'),
      );
      if (!askedApply && l < r) {
        const len = r - l + 1;
        askedApply = attachPredict(
          steps,
          `Gọi \`update\` tại nút ${id} (đoạn ${seg(id)}) với [u, v] = [${u}, ${v}], x = ${x}. ` +
            `Sau bước này \`st[${id}]\` bằng mấy?`,
          String(st[id]),
          [String(before + x), String(before), String(before + x * (len + 1))],
          2,
          `Đoạn nằm trọn nên apply: st[${id}] = ${before} + ${x} × ${len} = ${st[id]} ` +
            '(mỗi phần tử của đoạn đều được cộng x).',
        );
      }
      calls.pop();
      return;
    }
    opNode[String(id)] = 'visited';
    snap(
      L('push(id, l, r);', UPD),
      `Đoạn ${seg(id)} chỉ giao một phần với [${u}, ${v}], phải đi xuống hai con. ` +
        (lz[id] === 0
          ? `Trước đó gọi push, nhưng lz[${id}] = 0 nên không có gì để đẩy.`
          : `Trước đó gọi push để đẩy lz[${id}] = ${lz[id]} xuống con.`),
    );
    if (!askedPartial && depthOf[id] === 2) {
      const kinds = [
        'Không giao: quay lui ngay',
        'Nằm trọn: apply rồi dừng',
        'Giao một phần: push rồi xuống hai con',
      ];
      askedPartial = attachPredict(
        steps,
        `Gọi \`update\` tại nút ${id} (đoạn ${seg(id)}) với [u, v] = [${u}, ${v}]. Nút này rơi vào trường hợp nào?`,
        kinds[2],
        kinds,
        1,
        `Đoạn ${seg(id)} giao [${u}, ${v}] nhưng có phần tử nằm ngoài, nên phải xuống hai con.`,
      );
    }
    const m = Math.floor((l + r) / 2);
    update(2 * id, l, m, u, v, x);
    update(2 * id + 1, m + 1, r, u, v, x);
    cur = id;
    vars = { id: String(id), l: String(l), r: String(r), u: String(u), v: String(v), x: String(x) };
    const before = st[id];
    st[id] = st[2 * id] + st[2 * id + 1];
    snap(
      L('st[id] = st[2 * id]', UPD),
      `Hai con đã cập nhật xong, tính lại st[${id}] = ${st[2 * id]} + ${st[2 * id + 1]} = ${st[id]} ` +
        `(trước đó ${before}).`,
    );
    calls.pop();
  };
  update(1, 0, N - 1, UPD_U, UPD_V, UPD_X);
  for (let i = UPD_U; i <= UPD_V; i++) real[i] += UPD_X;
  cur = 0;
  vars = { u: String(UPD_U), v: String(UPD_V), x: String(UPD_X) };
  const tagged = IDS.filter((id) => lz[id] !== 0);
  const taggedInner = tagged.filter((id) => segL[id] < segR[id]);
  snap(
    L('st[id] = st[2 * id]', UPD),
    `Xong thao tác cộng ${UPD_X} trên đoạn [${UPD_U}, ${UPD_V}], mảng a thật giờ là [${real.join(', ')}]. ` +
      (taggedInner.length === 0
        ? `Nhãn chỉ nằm ở lá ${tagged.join(', ')}, lá không có con nên không bao giờ phải đẩy tiếp.`
        : `Chỉ ${tagged.length > 1 ? 'các nút' : 'nút'} ${tagged.join(', ')} mang nhãn, ` +
          `còn các con của ${taggedInner.length > 1 || tagged.length > 1 ? 'chúng' : 'nó'} vẫn giữ giá trị cũ.`),
  );

  // ---------- Giai đoạn 3: truy vấn tổng [u, v] ----------
  opNode = {};
  opEdge = {};
  const get = (id: number, l: number, r: number, u: number, v: number): number => {
    cur = id;
    vars = { id: String(id), l: String(l), r: String(r), u: String(u), v: String(v) };
    if (id > 1) opEdge[eid(id)] = 'tree';
    calls.push(`get(${id},${l},${r})`);
    if (v < l || r < u) {
      opNode[String(id)] = 'muted';
      if (id > 1) opEdge[eid(id)] = 'rejected';
      snap(L('if (v < l', GET), `Đoạn ${seg(id)} không giao [${u}, ${v}] nên đóng góp 0.`);
      calls.pop();
      return 0;
    }
    if (u <= l && r <= v) {
      opNode[String(id)] = 'done';
      snap(
        L('if (u <= l', GET),
        `Đoạn ${seg(id)} nằm trọn trong [${u}, ${v}]: lấy luôn st[${id}] = ${st[id]}` +
          (lz[id] !== 0 ? `. Giá trị này đã gồm phần cộng ${lz[id]} của nhãn nên không cần đẩy.` : '.'),
      );
      if (!askedGetFull && lz[id] !== 0) {
        const len = r - l + 1;
        const raw = st[id] - lz[id] * len;
        askedGetFull = attachPredict(
          steps,
          `Gọi \`get\` tại nút ${id} (đoạn ${seg(id)}) với [u, v] = [${u}, ${v}]. Lời gọi này trả về mấy?`,
          String(st[id]),
          [String(raw), String(st[id] + lz[id] * len), String(raw + lz[id])],
          0,
          `Đoạn nằm trọn nên trả về st[${id}] = ${st[id]}; st đã gồm phần cộng của nhãn lz[${id}].`,
        );
      }
      calls.pop();
      return st[id];
    }
    opNode[String(id)] = 'visited';
    if (lz[id] === 0) {
      snap(
        L('push(id, l, r);', GET),
        `Đoạn ${seg(id)} giao một phần với [${u}, ${v}] nên cần xuống hai con. lz[${id}] = 0 nên push không làm gì.`,
      );
    } else {
      const t = lz[id];
      const m0 = Math.floor((l + r) / 2);
      snap(
        L('if (lz[id] == 0)'),
        `Sắp đi xuống con của nút ${id}, nhưng nút này còn nhãn lz = ${t} nên hai con ` +
          `${2 * id}, ${2 * id + 1} đang giữ tổng cũ. Phải đẩy nhãn xuống trước khi dùng chúng.`,
      );
      if (!askedPush) {
        askedPush = attachPredict(
          steps,
          `Gọi \`get\` tại nút ${id} (đoạn ${seg(id)}) với [u, v] = [${u}, ${v}]. Bước kế tiếp là gì?`,
          `Đẩy lz[${id}] = ${t} xuống hai con`,
          [
            `Lấy luôn st[${id}] = ${st[id]}`,
            'Xuống hai con, không cần đẩy nhãn',
            'Trả về 0',
          ],
          3,
          `Đoạn ${seg(id)} chỉ giao một phần nên phải xuống con; lz[${id}] ≠ 0 nên ` +
            'push đẩy nhãn trước để tổng ở con đúng.',
        );
      }
      for (const [c, cl, cr] of [
        [2 * id, l, m0],
        [2 * id + 1, m0 + 1, r],
      ]) {
        const before = st[c];
        st[c] += t * (cr - cl + 1);
        lz[c] += t;
        snap(
          L(c === 2 * id ? 'apply(2 * id, l, m' : 'apply(2 * id + 1'),
          `Gọi apply cho con ${c} (đoạn ${seg(c)}): st[${c}] = ${before} + ${t} × ${cr - cl + 1} = ${st[c]}, ` +
            `lz[${c}] = ${lz[c]}.`,
        );
      }
      lz[id] = 0;
      snap(L('lz[id] = 0;'), `Nhãn đã chuyển xuống hai con nên gán lz[${id}] = 0. Giá trị st[${id}] = ${st[id]} vẫn đúng.`);
    }
    const m = Math.floor((l + r) / 2);
    const a = get(2 * id, l, m, u, v);
    const b = get(2 * id + 1, m + 1, r, u, v);
    cur = id;
    vars = { id: String(id), l: String(l), r: String(r), u: String(u), v: String(v), res: String(a + b) };
    snap(L('return get(2 * id'), `Nút ${id} ${seg(id)} trả về tổng hai phía: ${a} + ${b} = ${a + b}.`);
    calls.pop();
    return a + b;
  };
  const ans = get(1, 0, N - 1, Q_U, Q_V);
  let check = 0;
  for (let i = Q_U; i <= Q_V; i++) check += real[i];
  if (check !== ans) throw new Error(`sai: ${ans} != ${check}`);

  cur = 0;
  opEdge = {};
  vars = { kq: String(ans) };
  snap(
    L('return get(2 * id'),
    (Q_U === Q_V
      ? `Kết quả: tổng a[${Q_U}..${Q_V}] = a[${Q_U}] = ${ans}. `
      : `Kết quả: tổng a[${Q_U}..${Q_V}] = ${real.slice(Q_U, Q_V + 1).join(' + ')} = ${ans}. `) +
      'Mỗi thao tác chỉ thăm O(log n) nút: cập nhật dừng ở nút phủ trọn và ghi nhãn, ' +
      'nhãn chỉ được đẩy xuống khi có lời gọi cần đi qua nút đó.',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'segment-tree-lazy',
  title: 'Segment tree lan truyền lười (lazy propagation): bản chỉ có cộng đoạn',
  code,
  graph,
  graphFor: (input) => shapeOf(dataOf(input).a.length).graph,
  input,
  legend: [
    { kind: 'node', state: 'active', label: 'Đang xét' },
    { kind: 'node', state: 'highlight', label: 'Có lz (s=13 +2: lz=2)' },
    { kind: 'node', state: 'done', label: 'Phủ trọn: dừng' },
    { kind: 'node', state: 'visited', label: 'Giao một phần' },
    { kind: 'node', state: 'muted', label: 'Ngoài/chưa dựng' },
    { kind: 'edge', state: 'tree', label: 'Đã gọi' },
    { kind: 'edge', state: 'rejected', label: 'Quay lui' },
  ],
  buildTrace,
};

export default viz;
