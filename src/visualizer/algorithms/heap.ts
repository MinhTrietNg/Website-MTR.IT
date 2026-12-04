import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  EdgeState,
  NodeState,
  StructureView,
  TraceStep,
  VizGraph,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { inputInt, inputList } from '../customInput';

const code = `// Max-heap trên mảng, gốc ở h[1]; con của i là 2i và 2i+1
int h[N], sz = 0;

void push(int x) {
    h[++sz] = x;                 // đặt vào lá cuối
    int i = sz;
    while (i > 1 && h[i / 2] < h[i]) {
        swap(h[i / 2], h[i]);    // sift-up: đổi với cha
        i /= 2;
    }
}

int pop() {
    int top = h[1];
    h[1] = h[sz--];              // đưa lá cuối lên gốc
    int i = 1;
    while (2 * i <= sz) {
        int c = 2 * i;
        if (c + 1 <= sz && h[c + 1] > h[c]) c++;
        if (h[i] >= h[c]) break;
        swap(h[i], h[c]);        // sift-down: đổi với con lớn hơn
        i = c;
    }
    return top;
}

// Tương đương priority_queue<int> pq: pq.push(x), pq.top(), pq.pop()
int main() {
    for (int x : {4, 7, 2, 9, 5, 8}) push(x);
    for (int t = 0; t < 3; t++) cout << pop() << ' ';
}`;

/** Số ô tối đa của heap trong ví dụ (vị trí 1..CAP). */
const CAP = 6;
const SAMPLE_XS = [4, 7, 2, 9, 5, 8];
const SAMPLE_POPS = 3;

/** Ô nhập "Dữ liệu của em": các số lần lượt push và số lần pop sau đó. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'xs',
      label: 'Các số lần lượt push',
      kind: 'int-list',
      default: SAMPLE_XS,
      min: 0,
      max: 99,
      rangeWhy: 'vì nhãn cạnh mỗi nút của cây chỉ đủ chỗ cho hai chữ số',
      minLength: 2,
      maxLength: CAP,
      lengthWhy: `vì cây vẽ sẵn ${CAP} nút (ba tầng), và cần ít nhất 2 số để có một lần so sánh`,
      hint: `2 đến ${CAP} số từ 0 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.`,
    },
    {
      id: 'pops',
      label: 'Số lần pop',
      kind: 'int',
      default: SAMPLE_POPS,
      min: 1,
      max: CAP,
      rangeWhy: `vì heap chứa nhiều nhất ${CAP} số`,
      hint: 'Từ 1 tới số lượng số đã push.',
    },
  ],
  check: (v) => {
    const { xs, pops } = v;
    if (!Array.isArray(xs) || typeof pops !== 'number' || pops <= xs.length) return [];
    return [
      {
        field: 'pops',
        message:
          `Số lần pop phải ≤ ${xs.length} vì heap chỉ có ${xs.length} số; ` +
          'pop trên heap rỗng là lỗi (code không kiểm sz > 0).',
      },
    ];
  },
};

/** Khung code khi chạy với dữ liệu của em: hàm main dùng đúng dãy và số lần pop đã nhập. */
function codeFor(data: VizInputValues): string {
  const xs = inputList(data, 'xs', SAMPLE_XS);
  const pops = inputInt(data, 'pops', SAMPLE_POPS);
  return code
    .replace(`{${SAMPLE_XS.join(', ')}}`, `{${xs.join(', ')}}`)
    .replace(`t < ${SAMPLE_POPS};`, `t < ${pops};`);
}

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

const pid = (p: number): string => `p${p}`;
const eid = (child: number): string => `e${child}`;

const graph: VizGraph = {
  directed: false,
  nodes: [
    { id: 'p1', label: 'h[1]', x: 50, y: 12 },
    { id: 'p2', label: 'h[2]', x: 28, y: 34 },
    { id: 'p3', label: 'h[3]', x: 72, y: 34 },
    { id: 'p4', label: 'h[4]', x: 16, y: 58 },
    { id: 'p5', label: 'h[5]', x: 40, y: 58 },
    { id: 'p6', label: 'h[6]', x: 60, y: 58 },
  ],
  edges: [
    { id: 'e2', from: 'p1', to: 'p2' },
    { id: 'e3', from: 'p1', to: 'p3' },
    { id: 'e4', from: 'p2', to: 'p4' },
    { id: 'e5', from: 'p2', to: 'p5' },
    { id: 'e6', from: 'p3', to: 'p6' },
  ],
};

/** Đánh dấu cho một bước: vị trí đang di chuyển, đang so sánh, vừa đổi. */
interface Marks {
  active?: number;
  cmp?: number[];
  swapped?: [number, number];
  top?: boolean;
  /** Vừa lấy gốc ra khỏi heap. */
  justPopped?: boolean;
  /** Cạnh (theo vị trí con) đang so sánh hoặc vừa đổi. */
  edge?: { child: number; state: EdgeState };
}

function buildTrace(data?: VizInputValues): TraceStep[] {
  const INPUT = inputList(data, 'xs', SAMPLE_XS);
  const POPS = inputInt(data, 'pops', SAMPLE_POPS);
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };

  const h: number[] = new Array<number>(CAP + 1).fill(0);
  let sz = 0;
  const popped: number[] = [];
  const steps: TraceStep[] = [];
  let upCmp = 0; // số lần so sánh với cha trong sift-up, để chọn điểm dừng

  const snap = (
    line: number | number[],
    description: string,
    m: Marks,
    variables: Record<string, string>,
  ): void => {
    const nodes: Record<string, NodeState> = {};
    const edges: Record<string, EdgeState> = {};
    const badges: Record<string, string> = {};
    const cells: { value: string; state?: CellState }[] = [];
    for (let p = 1; p <= CAP; p++) {
      let ns: NodeState = 'default';
      let cs: CellState = 'default';
      if (p > sz) {
        ns = 'muted';
        cs = 'muted';
      } else {
        badges[pid(p)] = String(h[p]);
      }
      if (m.cmp?.includes(p)) {
        ns = 'frontier';
        cs = 'compare';
      }
      if (m.swapped && m.swapped.includes(p)) cs = 'swap';
      if (m.active === p) {
        ns = 'active';
        if (cs !== 'swap') cs = 'active';
      }
      if (m.top && p === 1) {
        ns = 'highlight';
        cs = 'highlight';
      }
      nodes[pid(p)] = ns;
      cells.push({ value: p <= sz ? String(h[p]) : '', state: cs });
      if (p > 1) edges[eid(p)] = p > sz ? 'muted' : 'default';
    }
    if (m.edge) edges[eid(m.edge.child)] = m.edge.state;

    const pointers: { index: number; label: string }[] = [];
    if (m.active !== undefined && m.active >= 1 && m.active <= CAP) {
      pointers.push({ index: m.active - 1, label: 'i' });
    }
    const cmp = m.cmp ?? [];
    for (const p of cmp) {
      if (p === m.active) continue;
      let label = 'c';
      if (p < (m.active ?? 0)) label = 'cha';
      else if (cmp.length === 2) label = p % 2 === 0 ? '2i' : '2i+1';
      pointers.push({ index: p - 1, label });
    }
    const board: BoardView = {
      rows: [{ label: 'h', cells, pointers }],
      colLabels: Array.from({ length: CAP }, (_, k) => String(k + 1)),
      caption: `Mảng h[1..${sz}] (sz = ${sz}); ô mờ nằm ngoài heap`,
    };
    const structures: StructureView[] = [
      {
        kind: 'list',
        title: 'Thứ tự pop() ra',
        items: popped.map((v, k) => ({
          label: String(v),
          state: k === popped.length - 1 && m.justPopped ? 'new' : 'default',
        })),
      },
    ];
    steps.push({
      line,
      description,
      nodes,
      edges,
      badges,
      structures,
      variables: { sz: String(sz), ...variables },
      board,
    });
  };

  snap(
    L('int h[N], sz = 0'),
    `Heap rỗng (sz = 0). Ta lần lượt push ${INPUT.join(', ')} rồi pop ${POPS} lần. ` +
      'Trong max-heap, mỗi nút cha luôn ≥ các nút con, nên phần tử lớn nhất nằm ở gốc h[1].',
    {},
    {},
  );

  // ---- push: thêm vào lá cuối rồi sift-up ----
  for (const x of INPUT) {
    snap(L('for (int x :'), `Gọi push(${x}).`, {}, { x: String(x) });
    sz++;
    h[sz] = x;
    let i = sz;
    snap(
      L('h[++sz] = x'),
      i === 1
        ? `Heap đang rỗng nên ${x} thành gốc h[1]; sz = 1.`
        : `Tăng sz lên ${sz} và đặt ${x} vào lá cuối h[${sz}]. Chỉ ở vị trí này cây mới còn đầy đủ từ trái sang phải. ` +
            `Cha của nó là h[${Math.floor(i / 2)}] = ${h[Math.floor(i / 2)]}.`,
      { active: i },
      { x: String(x), i: String(i) },
    );
    while (true) {
      if (i <= 1) {
        snap(
          L('while (i > 1'),
          sz === 1
            ? `i = 1 là gốc, không còn cha để so sánh: push(${x}) xong.`
            : `${x} đã lên tới gốc (i = 1) nên là phần tử lớn nhất heap. push(${x}) xong.`,
          { active: i },
          { x: String(x), i: String(i) },
        );
        break;
      }
      const p = Math.floor(i / 2);
      upCmp += 1;
      // Điểm dừng sift-up: lần so sánh với cha thứ 4 và thứ 7.
      const askUp = (): void => {
        if (upCmp !== 4 && upCmp !== 7) return;
        const swapIt = `Đổi chỗ ${x} với cha h[${p}]`;
        const stopIt = `Dừng: cha ≥ ${x}`;
        const up = h[p] < h[i];
        askNext(
          steps[steps.length - 1],
          `\`${x}\` đang ở \`h[${i}]\`, cha là \`h[${p}] = ${h[p]}\`. Sift-up làm gì?`,
          up ? swapIt : stopIt,
          [up ? stopIt : swapIt, `Đổi chỗ ${x} với con h[${2 * i}]`],
          upCmp === 4 ? 0 : 2,
          up
            ? `Cha ${h[p]} < ${x} là sai quy tắc max-heap nên đổi. Sift-up chỉ so với cha.`
            : `Cha ${h[p]} ≥ ${x} nên tính chất heap đã đúng, dừng.`,
        );
      };
      if (!(h[p] < h[i])) {
        snap(
          L('while (i > 1'),
          `So sánh với cha: h[${p}] = ${h[p]} ≥ h[${i}] = ${h[i]}, tính chất heap đã đúng nên dừng sift-up. push(${x}) xong.`,
          { active: i, cmp: [p], edge: { child: i, state: 'active' } },
          { x: String(x), i: String(i) },
        );
        askUp();
        break;
      }
      snap(
        L('while (i > 1'),
        `So sánh với cha: h[${p}] = ${h[p]} < h[${i}] = ${h[i]}. Cha nhỏ hơn con là sai quy tắc max-heap nên phải đổi chỗ.`,
        { active: i, cmp: [p], edge: { child: i, state: 'active' } },
        { x: String(x), i: String(i) },
      );
      askUp();
      [h[p], h[i]] = [h[i], h[p]];
      snap(
        [L('swap(h[i / 2], h[i])'), L('i /= 2')],
        `Đổi chỗ: ${x} lên h[${p}], ${h[i]} xuống h[${i}]; i = ${i} / 2 = ${p}. Tiếp tục so sánh ${x} với cha mới.`,
        { active: p, swapped: [p, i], edge: { child: i, state: 'highlight' } },
        { x: String(x), i: String(p) },
      );
      i = p;
    }
  }

  // ---- pop: lấy gốc, đưa lá cuối lên rồi sift-down ----
  for (let t = 0; t < POPS; t++) {
    snap(L('cout << pop()'), `Gọi pop() lần ${t + 1}.`, {}, { t: String(t) });
    const top = h[1];
    snap(
      L('int top = h[1]'),
      `Gốc h[1] = ${top} là phần tử lớn nhất heap, cũng là giá trị pop() trả về (giống pq.top()).`,
      { top: true },
      { top: String(top) },
    );
    const last = sz;
    // Ứng viên nhiễu: con lớn hơn của gốc (nhầm "đưa con lớn lên"). Con nào
    // chính là lá cuối thì không dùng làm nhiễu, vì đó là đáp án đúng.
    const bigKid = last >= 3 ? (h[3] > h[2] ? 3 : 2) : -1;
    const bigKidText =
      bigKid > 0 && bigKid !== last
        ? `con ${h[2] === h[3] ? '' : 'lớn hơn '}h[${bigKid}] = ${h[bigKid]}`
        : '';
    const otherKid = bigKid === 2 ? 3 : 2;
    const kid2Text = bigKid > 0 && otherKid !== last ? `h[${otherKid}] = ${h[otherKid]}` : '';
    h[1] = h[sz];
    sz--;
    popped.push(top);
    snap(
      L('h[1] = h[sz--]'),
      last === 1
        ? `Heap chỉ còn một phần tử nên chỉ cần giảm sz về 0.`
        : `Bỏ gốc đi sẽ để lại một ô trống ở đỉnh cây, nên lấy lá cuối h[${last}] = ${h[1]} đè lên gốc và giảm sz còn ${sz}. ` +
            `Cây vẫn đầy đủ nhưng gốc ${h[1]} có thể nhỏ hơn con, nên cần sift-down.`,
      last === 1 ? { justPopped: true } : { active: 1, swapped: [1, 1], justPopped: true },
      { top: String(top), i: '1' },
    );
    if (t === 0 && bigKid > 0) {
      askNext(
        steps[steps.length - 1],
        `pop() lấy gốc \`${top}\` ra. Phần tử nào được đưa lên gốc \`h[1]\`?`,
        `lá cuối h[${last}] = ${h[1]}`,
        [bigKidText, kid2Text].filter((w) => w !== ''),
        1,
        `Đưa lá cuối h[${last}] lên gốc rồi giảm sz thì cây vẫn đầy đủ từ trái ` +
          'sang phải; sau đó mới sift-down.',
      );
    }
    let i = 1;
    while (true) {
      if (sz === 0) {
        snap(
          L('while (2 * i <= sz)'),
          `Heap đã rỗng (sz = 0) nên không có gì để sift-down. Trả về ${top}.`,
          {},
          { top: String(top), i: '1' },
        );
        break;
      }
      if (2 * i > sz) {
        snap(
          L('while (2 * i <= sz)'),
          `2i = ${2 * i} > sz = ${sz} nên h[${i}] = ${h[i]} không có con, sift-down dừng. Trả về ${top}.`,
          { active: i },
          { top: String(top), i: String(i) },
        );
        break;
      }
      let c = 2 * i;
      const hasRight = c + 1 <= sz;
      const pick = hasRight && h[c + 1] > h[c] ? c + 1 : c;
      snap(
        [L('int c = 2 * i'), L('if (c + 1 <= sz')],
        hasRight
          ? `Hai con của h[${i}] là h[${c}] = ${h[c]} và h[${c + 1}] = ${h[c + 1]}. Chọn con lớn hơn, c = ${pick}, ` +
              `vì chỉ con lớn hơn mới được lên làm cha của con còn lại.`
          : `h[${i}] chỉ có một con h[${c}] = ${h[c]}, nên c = ${c}.`,
        { active: i, cmp: hasRight ? [c, c + 1] : [c] },
        { top: String(top), i: String(i), c: String(pick) },
      );
      // Điểm dừng: chọn con ở gốc trong lần pop thứ hai (nhiễu: con còn lại, i).
      if (t === 1 && i === 1 && hasRight) {
        askNext(
          steps[steps.length - 1],
          `\`h[${i}] = ${h[i]}\` có hai con \`h[${c}] = ${h[c]}\` và ` +
            `\`h[${c + 1}] = ${h[c + 1]}\`. Biến \`c\` bằng mấy?`,
          String(pick),
          [String(pick === c ? c + 1 : c), String(i)],
          0,
          `Chọn con lớn hơn (${h[pick]}), vì chỉ con lớn hơn mới làm cha được ` +
            'của con còn lại.',
        );
      }
      c = pick;
      // Điểm dừng: so sánh ở tầng 2 trong lần pop thứ hai.
      const askDown = (): void => {
        if (t !== 1 || i !== 2) return;
        const stopIt = 'Dừng (break)';
        const swapIt = `Đổi chỗ h[${i}] với h[${c}]`;
        const ok = h[i] >= h[c];
        askNext(
          steps[steps.length - 1],
          `\`h[${i}] = ${h[i]}\`, con được chọn là \`h[${c}] = ${h[c]}\`. Sift-down làm gì?`,
          ok ? stopIt : swapIt,
          [ok ? swapIt : stopIt, `Đổi chỗ h[${i}] với cha h[${Math.floor(i / 2)}]`],
          2,
          ok
            ? `${h[i]} ≥ ${h[c]} nên cha đã không nhỏ hơn con, tính chất heap đúng.`
            : `${h[i]} < ${h[c]}: cha nhỏ hơn con nên phải đổi xuống.`,
        );
      };
      if (h[i] >= h[c]) {
        snap(
          L('if (h[i] >= h[c]) break'),
          `h[${i}] = ${h[i]} ≥ con lớn hơn h[${c}] = ${h[c]} nên tính chất heap đã đúng, dừng. Trả về ${top}.`,
          { active: i, cmp: [c], edge: { child: c, state: 'active' } },
          { top: String(top), i: String(i), c: String(c) },
        );
        askDown();
        break;
      }
      snap(
        L('if (h[i] >= h[c]) break'),
        `h[${i}] = ${h[i]} < h[${c}] = ${h[c]}: cha nhỏ hơn con, phải đổi chỗ.`,
        { active: i, cmp: [c], edge: { child: c, state: 'active' } },
        { top: String(top), i: String(i), c: String(c) },
      );
      askDown();
      [h[i], h[c]] = [h[c], h[i]];
      snap(
        [L('swap(h[i], h[c])'), L('i = c;')],
        `Đổi chỗ: ${h[i]} lên h[${i}], ${h[c]} xuống h[${c}]; i = ${c}. Tiếp tục kiểm tra ${h[c]} với các con mới.`,
        { active: c, swapped: [i, c], edge: { child: c, state: 'highlight' } },
        { top: String(top), i: String(c) },
      );
      i = c;
    }
  }

  const rest = h.slice(1, sz + 1);
  snap(
    L('return top'),
    (POPS === 1
      ? `Kết thúc: pop() in ra ${popped[0]}, phần tử lớn nhất, đúng như priority_queue<int>. `
      : `Kết thúc: ${POPS === 3 ? 'ba' : POPS} lần pop() in ra ${popped.join(' ')} theo thứ tự ` +
        `${new Set(popped).size === popped.length ? 'giảm dần' : 'không tăng'}, đúng như priority_queue<int>. `) +
      (sz > 0
        ? `Heap còn ${sz} phần tử h[1..${sz}] = [${rest.join(', ')}], gốc ${h[1]} là lớn nhất. `
        : 'Heap đã rỗng (sz = 0). ') +
      'Mỗi push/pop chỉ đi một đường từ lá tới gốc nên tốn O(log n).',
    {},
    {},
  );
  return steps;
}

const heap: AlgorithmVisualization = {
  id: 'heap',
  title: 'Hàng đợi ưu tiên (priority_queue) và heap',
  code,
  graph,
  input,
  codeFor,
  legend: [
    { kind: 'node', state: 'active', label: 'Phần tử đang di chuyển (i)' },
    { kind: 'node', state: 'frontier', label: 'Đang so sánh' },
    { kind: 'node', state: 'highlight', label: 'Gốc (phần tử lớn nhất)' },
    { kind: 'node', state: 'muted', label: 'Ô trống (ngoài sz)' },
    { kind: 'edge', state: 'active', label: 'Cặp cha và con đang so sánh' },
    { kind: 'edge', state: 'highlight', label: 'Vừa đổi chỗ' },
  ],
  buildTrace,
};

export default heap;
