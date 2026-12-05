import type {
  AlgorithmVisualization,
  BoardPointer,
  BoardView,
  CellState,
  StructureItem,
  StructureView,
  TraceStep,
} from '../types';
import type { VizInputSpec, VizInputValues } from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputList } from '../customInput';
import { VIZ_LIMITS } from '../constants';

const code = [
  '// nxt[i] = chỉ số phần tử LỚN HƠN gần nhất bên phải a[i], -1 nếu không có',
  'int n, a[N], nxt[N];',
  '',
  'void nextGreater() {',
  '    stack<int> st; // lưu chỉ số; a[] giảm dần (không tăng) từ đáy lên đỉnh',
  '    for (int i = 0; i < n; i++) {',
  '        // a[i] là "phần tử lớn hơn" của mọi đỉnh nhỏ hơn nó',
  '        while (!st.empty() && a[st.top()] < a[i]) {',
  '            nxt[st.top()] = i;',
  '            st.pop();',
  '        }',
  '        st.push(i); // i chờ phần tử lớn hơn ở phía sau',
  '    }',
  '    while (!st.empty()) { // còn lại: không có phần tử lớn hơn',
  '        nxt[st.top()] = -1;',
  '        st.pop(); // vị trí này xong',
  '    }',
  '}',
  '',
  'void printAnswer() {',
  '    for (int i = 0; i < n; i++)',
  "        cout << (nxt[i] == -1 ? -1 : a[nxt[i]]) << ' ';",
  '}',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const k = lines.findIndex((l) => l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};

// Dãy 10 số: có hai số 5 bằng nhau và một lần bật liền 4 phần tử
const SAMPLE_A = [2, 7, 3, 1, 5, 5, 4, 9, 6, 8];

/** Ô nhập "Dữ liệu của em": dãy cần tìm phần tử lớn hơn gần nhất. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Dãy a',
      kind: 'int-list',
      default: SAMPLE_A,
      min: 0,
      max: 99,
      minLength: 2,
      maxLength: 12,
      hint: '2 đến 12 số từ 0 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
  ],
};

/** Lời dẫn quá dài (dữ liệu của em) thì dùng bản ngắn. */
const fit = (full: string, short: string): string =>
  [...full].length <= VIZ_LIMITS.stepDescMax ? full : short;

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

function buildTrace(data?: VizInputValues): TraceStep[] {
  const A = inputList(data, 'a', SAMPLE_A);
  const n = A.length;
  const steps: TraceStep[] = [];
  const nxt: (number | null)[] = new Array<number | null>(n).fill(null);
  const st: number[] = [];

  type Marks = {
    i?: number;
    compare?: number;
    swapA?: number; // ô a[] vừa bị bật
    swapNxt?: number; // ô nxt[] vừa được ghi
    final?: boolean;
    stackState?: Record<number, StructureItem['state']>;
  };

  const board = (m: Marks, caption: string): BoardView => {
    const inStack = new Set(st);
    const aCells = A.map((v, idx) => {
      let state: CellState = 'default';
      if (nxt[idx] !== null) state = 'sorted';
      if (inStack.has(idx)) state = 'window';
      if (m.i !== undefined && idx > m.i) state = 'muted';
      if (idx === m.compare) state = 'compare';
      if (idx === m.swapA) state = 'swap';
      if (idx === m.i) state = 'active';
      return { value: String(v), state };
    });
    const ptrs: BoardPointer[] = [];
    if (m.i !== undefined) ptrs.push({ index: m.i, label: 'i' });
    if (st.length > 0) ptrs.push({ index: st[st.length - 1], label: 'top' });
    const nxtCells = nxt.map((v, idx) => {
      let state: CellState = v === null ? 'default' : 'sorted';
      if (m.final && v !== null) state = v === -1 ? 'muted' : 'selected';
      if (idx === m.swapNxt) state = 'swap';
      return { value: v === null ? '' : String(v), state };
    });
    const valCells = nxt.map((v, idx) => {
      let state: CellState = v === null ? 'default' : 'sorted';
      if (m.final && v !== null) state = v === -1 ? 'muted' : 'selected';
      if (idx === m.swapNxt) state = 'swap';
      const value = v === null ? '' : v === -1 ? '-1' : String(A[v]);
      return { value, state };
    });
    return {
      rows: [
        { label: 'a', cells: aCells, pointers: ptrs },
        { label: 'nxt', cells: nxtCells },
        { label: 'a[nxt]', cells: valCells },
      ],
      colLabels: A.map((_, idx) => String(idx)),
      caption,
    };
  };

  const stackView = (marks: Record<number, StructureItem['state']> = {}) => {
    const s: StructureView = {
      kind: 'stack',
      title: 'stack<int> st (chỉ số, đỉnh ở cuối)',
      items: st.map((idx, pos) => ({
        label: String(idx),
        value: `a=${A[idx]}`,
        state: marks[pos] ?? 'default',
      })),
    };
    return [s];
  };

  const stackText = (): string =>
    st.length === 0
      ? 'rỗng'
      : `[${st.map((idx) => `${idx}(${A[idx]})`).join(', ')}]`;

  const snap = (
    line: number | number[],
    description: string,
    m: Marks,
    caption: string,
    variables: Record<string, string> = {},
  ) => {
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: stackView(m.stackState),
      variables: { ...variables },
      board: board(m, caption),
    });
  };

  snap(
    L('stack<int> st'),
    `Bắt đầu với stack rỗng. Stack lưu các chỉ số chưa tìm được phần tử lớn hơn. ` +
      `Giá trị của chúng giảm dần từ đáy lên đỉnh, nên đỉnh luôn là phần tử ` +
      `nhỏ nhất đang chờ.`,
    {},
    'Duyệt a[] từ trái sang phải',
  );

  // Điểm dừng "vòng while làm gì tiếp": bật hay dừng (nhiễu: ghi giá trị thay chỉ số).
  const askWhile = (i: number, t: number, slot: number): void => {
    const pop = `Bật ${t}, ghi nxt[${t}] = ${i}`;
    const stop = `Dừng bật (rồi đẩy ${i})`;
    const popVal = `Bật ${t}, ghi nxt[${t}] = ${A[i]}`;
    const willPop = A[t] < A[i];
    askNext(
      steps[steps.length - 1],
      `\`i = ${i}\` (a = ${A[i]}), đỉnh stack là \`${t}\` (a = ${A[t]}). ` +
        'Vòng while làm gì tiếp?',
      willPop ? pop : stop,
      willPop ? [stop, popVal] : [pop, popVal],
      slot,
      willPop
        ? `a[${t}] = ${A[t]} < ${A[i]} nên ${i} là phần tử lớn hơn gần nhất của ${t}. ` +
            `nxt lưu chỉ số ${i}, không lưu giá trị ${A[i]}.`
        : `a[${t}] = ${A[t]} không nhỏ hơn hẳn a[${i}] = ${A[i]} (điều kiện dùng <), ` +
            'nên vòng while dừng.',
    );
  };
  const askedPop = new Set<number>(); // các thứ tự bật trong một vòng i đã hỏi
  let askedEqual = false;
  let askedClean = false;

  for (let i = 0; i < n; i++) {
    const vars = (): Record<string, string> => ({
      i: String(i),
      'a[i]': String(A[i]),
      top: st.length ? String(st[st.length - 1]) : '—',
    });
    let popIdx = 0; // thứ tự lần bật trong vòng i này
    while (st.length > 0 && A[st[st.length - 1]] < A[i]) {
      const t = st[st.length - 1];
      nxt[t] = i;
      st.pop();
      const askHere = popIdx >= 1 && popIdx <= 2 && !askedPop.has(popIdx);
      if (askHere) askedPop.add(popIdx);
      const slotHere = popIdx === 1 ? 0 : 2;
      popIdx += 1;
      const popHead =
        `a[top] = a[${t}] = ${A[t]} < a[${i}] = ${A[i]}: phần tử lớn hơn gần ` +
        `nhất bên phải của vị trí ${t} là ${i}, vì mọi phần tử nằm giữa hai vị trí ` +
        `này đều không lớn hơn a[${t}] (nếu có thì ${t} đã bị bật từ trước). Ghi nxt[${t}] = ${i} ` +
        `rồi bật ${t} khỏi stack.`;
      snap(
        [L('while (!st.empty() && a[st.top()]'), L('nxt[st.top()] = i'), L('st.pop()')],
        fit(`${popHead} Stack còn ${stackText()}.`, popHead),
        { i, swapA: t, swapNxt: t },
        `i = ${i}: bật ${t}`,
        { ...vars(), popped: String(t) },
      );
      if (askHere && slotHere === 2) {
        // Cùng bước bật, hỏi khía cạnh khác: phần tử nào ra đỉnh stack sau khi bật.
        const nt = st.length > 0 ? st[st.length - 1] : -1;
        const newTop = nt >= 0 ? `Chỉ số ${nt} (a = ${A[nt]})` : 'Stack rỗng, vòng while dừng';
        askNext(
          steps[steps.length - 1],
          `Vừa bật ${t} khỏi stack khi \`i = ${i}\` (a = ${A[i]}). ` +
            'Vòng while kiểm tiếp phần tử nào ở đỉnh stack?',
          newTop,
          [`Chỉ số ${t} (vừa bật)`, `Chỉ số ${i} (đang xét)`, 'Stack rỗng, vòng while dừng'],
          1,
          nt >= 0
            ? `Bật ${t} thì phần tử ngay dưới nó là ${nt} (a = ${A[nt]}) lên đỉnh; vòng while so a[${nt}] với a[${i}] = ${A[i]}.`
            : `Stack hết phần tử nên vòng while dừng, rồi đẩy ${i} vào.`,
        );
      } else if (askHere) askWhile(i, t, slotHere);
    }
    if (st.length === 0) {
      snap(
        L('while (!st.empty() && a[st.top()]'),
        i === 0
          ? `i = 0: stack rỗng nên vòng while không chạy; chưa có gì để so với a[0] = ${A[0]}.`
          : `Stack đã rỗng: mọi phần tử trước ${i} đều đã có đáp án, dừng vòng while.`,
        { i },
        `i = ${i}: dừng bật`,
        vars(),
      );
    } else {
      const t = st[st.length - 1];
      snap(
        L('while (!st.empty() && a[st.top()]'),
        `a[top] = a[${t}] = ${A[t]} ${A[t] === A[i] ? '=' : '>'} a[${i}] = ${A[i]}` +
          `, không nhỏ hơn hẳn nên dừng bật` +
          (A[t] === A[i]
            ? ` (hai số bằng nhau thì a[${i}] không lớn hơn).`
            : `. Các phần tử dưới ${t} đều ≥ a[${t}] (stack không tăng) nên cũng không cần xét.`),
        { i, compare: t },
        `i = ${i}: dừng bật`,
        vars(),
      );
      if (A[t] === A[i] && !askedEqual) {
        askedEqual = true;
        askWhile(i, t, 1);
      }
    }
    st.push(i);
    snap(
      L('st.push(i)'),
      fit(
        `Đẩy ${i} (a = ${A[i]}) lên đỉnh stack để chờ phần tử lớn hơn nó ở phía ` +
          `sau. Stack là ${stackText()}, vẫn giảm dần từ đáy lên đỉnh.`,
        `Đẩy ${i} (a = ${A[i]}) lên đỉnh stack để chờ phần tử lớn hơn nó ở phía ` +
          'sau. Stack vẫn giảm dần từ đáy lên đỉnh.',
      ),
      { i, stackState: { [st.length - 1]: 'new' } },
      `i = ${i}: đẩy ${i}`,
      vars(),
    );
  }

  while (st.length > 0) {
    const t = st[st.length - 1];
    const before = stackText();
    const below = st.length > 1 ? st[st.length - 2] : t + 1;
    nxt[t] = -1;
    st.pop();
    snap(
      [L('nxt[st.top()] = -1'), L('st.pop(); //')],
      `Duyệt hết dãy mà ${t} (a = ${A[t]}) vẫn còn trong stack, tức không có ` +
        `phần tử nào bên phải lớn hơn nó. Ghi nxt[${t}] = -1.`,
      { swapA: t, swapNxt: t },
      `Dọn stack: bật ${t}`,
      { top: String(t) },
    );
    // Điểm dừng: lần dọn stack đầu tiên (nhiễu: chỉ số bên dưới, n, 0).
    if (!askedClean) {
      askedClean = true;
      askNext(
        steps[steps.length - 1],
        `Hết vòng for, stack còn ${before}. Bước kế ghi \`nxt[${t}]\` bằng mấy?`,
        '-1',
        [String(below), String(n), '0'],
        2,
        `Không còn phần tử nào phía sau bật được ${t}, tức bên phải không có số ` +
          `lớn hơn a[${t}] = ${A[t]}. Quy ước ghi -1.`,
      );
    }
  }

  const ans = nxt.map((v) => (v === null || v === -1 ? -1 : A[v]));
  snap(
    L('cout << (nxt[i] == -1'),
    `Kết quả phần tử lớn hơn gần nhất bên phải: [${ans.join(', ')}]. ` +
      `Mỗi chỉ số được đẩy vào và bật ra khỏi stack đúng một lần, nên tổng ` +
      `thời gian là O(n) dù có lúc bật liền nhiều phần tử.`,
    { final: true },
    'Hoàn tất: O(n)',
    { n: String(n) },
  );
  return steps;
}

const monotonicStack: AlgorithmVisualization = {
  id: 'monotonic-stack',
  title: 'Ngăn xếp đơn điệu: phần tử lớn hơn gần nhất',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default monotonicStack;
