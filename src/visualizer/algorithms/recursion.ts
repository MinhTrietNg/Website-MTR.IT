import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  StructureItem,
  StructureView,
  TraceStep,
  VizEdge,
  VizInputSpec,
  VizInputValues,
  VizNode,
} from '../types';
import { inputInt } from '../customInput';

const FIB_N = 5;
const SAMPLE_BITS = 3;

/**
 * Ô nhập "Dữ liệu của em": độ dài n của dãy nhị phân ở phần 2. Phần 1 giữ
 * fib(5) vì cây lời gọi là đồ thị vẽ sẵn, không đổi theo dữ liệu.
 */
const input: VizInputSpec = {
  fields: [
    {
      id: 'n',
      label: 'Phần 2: độ dài n của dãy nhị phân',
      kind: 'int',
      default: SAMPLE_BITS,
      min: 1,
      max: 4,
      rangeWhy: 'vì có 2ⁿ dãy phải in: n = 5 đã là 32 dãy, mô phỏng quá dài',
      hint: 'Một số nguyên từ 1 đến 4. Phần 1 vẫn là fib(5).',
    },
  ],
};

/** Mã C++ với độ dài dãy nhị phân cho trước (mẫu hoặc dữ liệu của em). */
const makeCode = (bits: number): string => [
  '// Phần 1: Fibonacci đệ quy',
  'int fib(int n) {',
  '    if (n <= 1) return n;            // điểm dừng',
  '    return fib(n - 1) + fib(n - 2);  // công thức đệ quy',
  '}',
  '',
  '// Phần 2: sinh mọi dãy nhị phân độ dài n',
  `int n = ${bits}, x[${bits + 1}];`,
  'void gen(int i) {',
  '    if (i > n) {                     // đã điền đủ n bit',
  '        for (int j = 1; j <= n; j++) cout << x[j];',
  "        cout << '\\n';",
  '        return;',
  '    }',
  '    for (int c = 0; c <= 1; c++) {',
  '        x[i] = c;                    // chọn bit thứ i',
  '        gen(i + 1);                  // điền tiếp bit i + 1',
  '    }',
  '}',
  '',
  '// main: cout << fib(5) << "\\n"; gen(1);',
].join('\n');

const code = makeCode(SAMPLE_BITS);

// Số dòng không đổi theo dữ liệu nên tra dòng trên code mẫu là đủ.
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
/** Viết số mũ bằng chữ số mũ Unicode (3 → ³) cho lời mô tả. */
const sup = (k: number): string =>
  String(k)
    .split('')
    .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
    .join('');

// Cây lời gọi fib(5): đỉnh đánh số theo thứ tự được gọi (n1 = fib(5)).
interface CallNode {
  id: string;
  n: number;
  depth: number;
  parent: string | null;
  kids: string[];
}

function buildCallTree(): CallNode[] {
  const out: CallNode[] = [];
  const rec = (n: number, depth: number, parent: string | null): string => {
    const id = `n${out.length + 1}`;
    const node: CallNode = { id, n, depth, parent, kids: [] };
    out.push(node);
    if (n > 1) {
      node.kids.push(rec(n - 1, depth + 1, id));
      node.kids.push(rec(n - 2, depth + 1, id));
    }
    return id;
  };
  rec(FIB_N, 0, null);
  return out;
}

const CALLS = buildCallTree();
const byId = new Map(CALLS.map((c) => [c.id, c]));

// Bố cục: lá cách đều theo thứ tự trái sang phải, đỉnh trong ở giữa hai con.
function layout(): VizNode[] {
  const xs = new Map<string, number>();
  let leaf = 0;
  const place = (id: string): number => {
    const c = byId.get(id);
    if (!c) throw new Error(id);
    if (c.kids.length === 0) {
      const x = 8 + 12 * leaf;
      leaf += 1;
      xs.set(id, x);
      return x;
    }
    const a = place(c.kids[0]);
    const b = place(c.kids[1]);
    const x = (a + b) / 2;
    xs.set(id, x);
    return x;
  };
  place('n1');
  return CALLS.map((c) => ({
    id: c.id,
    label: `f(${c.n})`,
    x: xs.get(c.id) ?? 50,
    y: 8 + 14 * c.depth,
  }));
}

const nodes = layout();
const edges: VizEdge[] = CALLS.filter((c) => c.parent !== null).map((c) => ({
  id: `${c.parent}-${c.id}`,
  from: c.parent ?? '',
  to: c.id,
}));

function buildTrace(data?: VizInputValues): TraceStep[] {
  const BITS = inputInt(data, 'n', SAMPLE_BITS);
  const steps: TraceStep[] = [];
  const nodeSt: Record<string, NodeState> = {};
  const edgeSt: Record<string, EdgeState> = {};
  const badges: Record<string, string> = {};
  for (const c of CALLS) nodeSt[c.id] = 'muted';
  for (const e of edges) edgeSt[e.id] = 'muted';

  // Phần 1: ngăn xếp lời gọi fib, giá trị đã biết và số lần gọi theo n.
  const stack: string[] = [];
  const known: (number | null)[] = Array<number | null>(FIB_N + 1).fill(null);
  const cnt: number[] = Array<number>(FIB_N + 1).fill(0);
  let totalCalls = 0;
  let rightCalls = 0; // số lần gọi vế phải fib(n - 2), để chọn điểm dừng
  let backtracks = 0; // số lần gen(i) quay lui thử bit 1

  // Phần 2: mảng x, ngăn xếp gen, các dãy đã in.
  const x: number[] = Array<number>(BITS + 1).fill(-1);
  const genStack: { i: number; c: number }[] = [];
  const printed: string[] = [];
  let phase = 1;
  let vars: Record<string, string> = {};

  const snap = (line: number | number[], description: string) => {
    const structures: StructureView[] = [];
    if (phase === 1) {
      structures.push({
        kind: 'stack',
        title: 'Call stack',
        items: stack.map((id, k) => ({
          label: `fib(${byId.get(id)?.n ?? 0})`,
          state: k === stack.length - 1 ? 'active' : 'default',
        })),
      });
      structures.push({
        kind: 'array',
        title: 'fib(n) đã tính',
        items: known.map((v, k) => ({ label: String(k), value: v === null ? '-' : String(v) })),
      });
      structures.push({
        kind: 'array',
        title: 'Số lần gọi fib(n)',
        items: cnt.map((v, k) => ({
          label: String(k),
          value: String(v),
          state: v > 1 ? 'new' : 'default',
        })),
      });
    } else {
      structures.push({
        kind: 'stack',
        title: 'Call stack',
        items: genStack.map((f, k) => ({
          label: `gen(${f.i})`,
          value: f.c >= 0 ? `c=${f.c}` : undefined,
          state: k === genStack.length - 1 ? 'active' : 'default',
        })),
      });
      const cur = genStack.length ? genStack[genStack.length - 1].i : 0;
      structures.push({
        kind: 'array',
        title: BITS === 1 ? 'x[1]' : `x[1..${BITS}]`,
        items: x.slice(1).map((v, k) => ({
          label: String(k + 1),
          value: v < 0 ? '-' : String(v),
          state: k + 1 === cur ? 'active' : 'default',
        })),
      });
      const items: StructureItem[] = printed.map((s, k) => ({
        label: s,
        state: k === printed.length - 1 ? 'new' : 'default',
      }));
      structures.push({ kind: 'list', title: 'Các dãy đã in', items });
    }
    steps.push({
      line,
      description,
      nodes: { ...nodeSt },
      edges: { ...edgeSt },
      badges: { ...badges },
      structures,
      variables: { ...vars },
    });
  };

  snap(
    L('int fib(int n)'),
    'Bắt đầu với fib(5). Mỗi đỉnh của cây là một lời gọi hàm, đỉnh mờ là lời gọi chưa xảy ra. ' +
      'Lời gọi đang chạy nằm trên đỉnh call stack.',
  );

  const fib = (id: string): number => {
    const c = byId.get(id);
    if (!c) throw new Error(id);
    const n = c.n;
    totalCalls += 1;
    cnt[n] += 1;
    if (stack.length) nodeSt[stack[stack.length - 1]] = 'frontier';
    stack.push(id);
    nodeSt[id] = 'active';
    if (c.parent) edgeSt[`${c.parent}-${id}`] = 'active';
    vars = { n: String(n), 'số lời gọi': String(totalCalls), 'độ sâu stack': String(stack.length) };
    const parentN = c.parent ? byId.get(c.parent)?.n ?? 0 : 0;
    const from = c.parent ? `fib(${parentN}) gọi fib(${n}). ` : '';
    const again = cnt[n] > 1 && n >= 2 ? ` fib(${n}) được gọi lần thứ ${cnt[n]} và phải tính lại từ đầu.` : '';
    // Điểm dừng: lần đầu một lời gọi là vế phải fib(n - 2) của cha.
    const isRight = c.parent !== null && byId.get(c.parent)?.kids[1] === id;
    if (isRight) rightCalls += 1;
    const askRight = (): void => {
      if (!isRight || rightCalls !== 1) return;
      askNext(
        steps[steps.length - 1],
        `\`fib(${parentN - 1})\` vừa trả về cho \`fib(${parentN})\`. Lời gọi kế tiếp là gì?`,
        `Gọi fib(${n})`,
        [`fib(${parentN}) trả về luôn`, `Gọi lại fib(${parentN - 1})`],
        1,
        'Lệnh `return fib(n - 1) + fib(n - 2)` cần cả hai vế: vế trái xong thì ' +
          `mới gọi vế phải fib(${parentN} - 2) = fib(${n}).`,
      );
    };
    let res: number;
    if (n <= 1) {
      res = n;
      badges[id] = `=${res}`;
      known[n] = res;
      snap(
        L('if (n <= 1)'),
        `${from}Với n = ${n} ≤ 1, hàm dừng: trả về ngay ${res}, không gọi đệ quy nữa.${again}`,
      );
      askRight();
    } else {
      snap(
        L('int fib(int n)'),
        `${from}Với n = ${n} > 1, chưa có kết quả ngay mà phải gọi fib(${n - 1}) rồi fib(${n - 2}). ` +
          `Trong lúc đó fib(${n}) tạm dừng, chờ trên stack.${again}`,
      );
      askRight();
      const a = fib(c.kids[0]);
      nodeSt[id] = 'active';
      const b = fib(c.kids[1]);
      nodeSt[id] = 'active';
      res = a + b;
      badges[id] = `=${res}`;
      known[n] = res;
      vars = { n: String(n), 'fib(n-1)': String(a), 'fib(n-2)': String(b), 'số lời gọi': String(totalCalls) };
      snap(
        L('return fib(n - 1)'),
        `Hai lời gọi con của fib(${n}) đã xong: fib(${n - 1}) = ${a}, fib(${n - 2}) = ${b}. ` +
          `fib(${n}) trả về ${a} + ${b} = ${res} rồi rời khỏi stack.`,
      );
      // Điểm dừng: giá trị trả về của fib(FIB_N - 1) (nhiễu: quên cộng, nhầm fib(n) = n).
      if (n === FIB_N - 1) {
        askNext(
          steps[steps.length - 1],
          `Hai lời gọi con của \`fib(${n})\` đã trả về. \`fib(${n})\` trả về mấy?`,
          String(res),
          [String(a), String(res + 1), String(n)],
          3,
          `fib(${n}) = fib(${n - 1}) + fib(${n - 2}) = ${a} + ${b}; hai giá trị con ` +
            'đã ghi trên badge của hai đỉnh con.',
        );
      }
    }
    known[n] = res;
    stack.pop();
    nodeSt[id] = 'done';
    if (c.parent) edgeSt[`${c.parent}-${id}`] = 'tree';
    if (stack.length) nodeSt[stack[stack.length - 1]] = 'active';
    return res;
  };

  const ans = fib('n1');
  // Tô các lời gọi bị lặp lại (gốc của cây con trùng).
  const seenN = new Set<number>();
  const dup: string[] = [];
  for (const c of CALLS) {
    if (c.n >= 2 && seenN.has(c.n)) dup.push(c.id);
    seenN.add(c.n);
  }
  for (const id of dup) nodeSt[id] = 'highlight';
  vars = { 'fib(5)': String(ans), 'số lời gọi': String(totalCalls) };
  snap(
    L('return fib(n - 1)'),
    `fib(5) = ${ans} nhưng phải gọi hàm ${totalCalls} lần. Các đỉnh tô đậm là bài toán con bị tính lại: ` +
      `fib(3) được gọi ${cnt[3]} lần, fib(2) được gọi ${cnt[2]} lần. Số lời gọi tăng theo hàm mũ khi n tăng. ` +
      'Lưu lại kết quả đã tính để khỏi tính lại là ý tưởng của quy hoạch động.',
  );

  // Phần 2: sinh dãy nhị phân. Cây fib giữ lại ở trạng thái mờ.
  phase = 2;
  for (const c of CALLS) nodeSt[c.id] = 'muted';
  for (const e of edges) edgeSt[e.id] = 'muted';
  vars = { n: String(BITS) };

  const gen = (i: number) => {
    genStack.push({ i, c: -1 });
    vars = { i: String(i), n: String(BITS) };
    if (i > BITS) {
      const s = x.slice(1).join('');
      printed.push(s);
      vars = { i: String(i), 'dãy': s, 'đã in': String(printed.length) };
      snap(
        [L('if (i > n)'), L('cout << x[j]')],
        `gen(${i}): i = ${i} > n = ${BITS}, cả ${BITS} bit đã được chọn nên dừng. ` +
          `In dãy ${s} (dãy thứ ${printed.length}) rồi quay lui về gen(${i - 1}).`,
      );
      genStack.pop();
      return;
    }
    if (i === 1) {
      snap(
        L('void gen(int i)'),
        'Sang phần 2, cây fib để mờ phía sau. Gọi gen(1) để điền bit thứ 1. Mỗi lời gọi gen(i) thử lần lượt 0 rồi 1 cho x[i], ' +
          'sau đó giao phần còn lại cho gen(i + 1).',
      );
    }
    for (let c = 0; c <= 1; c++) {
      x[i] = c;
      for (let k = i + 1; k <= BITS; k++) x[k] = -1;
      genStack[genStack.length - 1].c = c;
      vars = { i: String(i), c: String(c), n: String(BITS) };
      const prefix = x.slice(1, i + 1).join('');
      const why =
        c === 0
          ? `thử bit 0 trước cho x[${i}].`
          : `nhánh x[${i}] = 0 đã sinh xong mọi dãy của nó, giờ quay lui và thử bit 1.`;
      snap(
        [L('x[i] = c;'), L('gen(i + 1);')],
        `gen(${i}): ${why} Tiền tố hiện tại là ${prefix}, gọi gen(${i + 1}) để điền tiếp.`,
      );
      // Điểm dừng: hai lần quay lui đầu tiên ở tầng thấp hơn tầng lá (lùi một
      // tầng sau 001, lùi hai tầng sau 011).
      if (c === 1 && i < BITS) {
        backtracks += 1;
        if (backtracks <= 2) {
          askNext(
            steps[steps.length - 1],
            `Vừa in \`${printed[printed.length - 1]}\`. Bước kế, lời gọi nào ` +
              'gán bit mới?',
            `gen(${i}) gán x[${i}] = 1`,
            [
              `gen(${BITS}) gán x[${BITS}] = 1`,
              `gen(1) gán x[1] = 1`,
              `gen(2) gán x[2] = 1`,
              `gen(1) gán x[1] = 0`,
            ],
            2,
            `Các lời gọi từ gen(${i + 1}) trở xuống đã thử đủ 0 và 1 nên kết thúc; ` +
              `quay lui về gen(${i}), nơi c = 1 chưa thử.`,
          );
        }
      }
      gen(i + 1);
    }
    genStack.pop();
  };

  gen(1);
  for (let k = 1; k <= BITS; k++) x[k] = -1;
  vars = { 'số dãy': String(printed.length) };
  // Nhiều hơn 8 dãy thì chỉ nêu vài dãy đầu và dãy cuối cho lời dẫn không quá dài.
  const order =
    printed.length <= 8
      ? printed.join(', ')
      : `${printed.slice(0, 3).join(', ')}, …, ${printed[printed.length - 1]}`;
  snap(
    L('void gen(int i)'),
    `Hoàn tất: đã in đủ ${printed.length} = 2${sup(BITS)} dãy theo thứ tự ${order}. ` +
      'Mỗi tầng đệ quy chọn một bit, chọn xong thì quay lui để đổi lựa chọn. Thuật toán quay lui luôn theo khung này.',
  );
  if (data && BITS !== SAMPLE_BITS) {
    // Phần 1 giống hệt mẫu: báo ngay ở bước đầu là dữ liệu của em bắt đầu từ đâu.
    // n bằng mẫu thì cả trace là trace mẫu, không cần báo.
    const part2 = steps.findIndex((s) => s.description.startsWith('Sang phần 2'));
    steps[0] = {
      ...steps[0],
      description:
        `${steps[0].description} Phần 1 giống mẫu; phần dãy nhị phân với n = ${BITS} ` +
        `của em bắt đầu từ bước ${part2 + 1}.`,
    };
  }
  return steps;
}

const recursion: AlgorithmVisualization = {
  id: 'recursion',
  title: 'Đệ quy: cây lời gọi fib(5) và sinh dãy nhị phân',
  code,
  stage: 'graph',
  graph: { directed: true, nodes, edges },
  legend: [
    { kind: 'node', state: 'active', label: 'Lời gọi đang chạy (đỉnh stack)' },
    { kind: 'node', state: 'frontier', label: 'Đang chờ con trả về (trong stack)' },
    { kind: 'node', state: 'done', label: 'Đã trả về (badge là giá trị)' },
    { kind: 'node', state: 'highlight', label: 'Bài toán con bị tính lại' },
    { kind: 'node', state: 'muted', label: 'Chưa được gọi' },
    { kind: 'edge', state: 'active', label: 'Lời gọi đang mở' },
    { kind: 'edge', state: 'tree', label: 'Lời gọi đã xong' },
  ],
  input,
  codeFor: (data) => makeCode(inputInt(data, 'n', SAMPLE_BITS)),
  buildTrace,
};

export default recursion;
