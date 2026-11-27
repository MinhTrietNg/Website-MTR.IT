import type {
  AlgorithmVisualization,
  BoardPointer,
  BoardView,
  CellState,
  StructureItem,
  StructureView,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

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
const A = [2, 7, 3, 1, 5, 5, 4, 9, 6, 8];

function buildTrace(): TraceStep[] {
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

  for (let i = 0; i < n; i++) {
    const vars = (): Record<string, string> => ({
      i: String(i),
      'a[i]': String(A[i]),
      top: st.length ? String(st[st.length - 1]) : '—',
    });
    while (st.length > 0 && A[st[st.length - 1]] < A[i]) {
      const t = st[st.length - 1];
      nxt[t] = i;
      st.pop();
      snap(
        [L('while (!st.empty() && a[st.top()]'), L('nxt[st.top()] = i'), L('st.pop()')],
        `a[top] = a[${t}] = ${A[t]} < a[${i}] = ${A[i]}: phần tử lớn hơn gần ` +
          `nhất bên phải của vị trí ${t} là ${i}, vì mọi phần tử nằm giữa hai vị trí ` +
          `này đều không lớn hơn a[${t}] (nếu có phần tử lớn hơn thì ${t} đã bị bật từ trước). Ghi nxt[${t}] = ${i} ` +
          `rồi bật ${t} khỏi stack. Stack còn ${stackText()}.`,
        { i, swapA: t, swapNxt: t },
        `i = ${i}: bật ${t}`,
        { ...vars(), popped: String(t) },
      );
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
    }
    st.push(i);
    snap(
      L('st.push(i)'),
      `Đẩy ${i} (a = ${A[i]}) lên đỉnh stack để chờ phần tử lớn hơn nó ở phía ` +
        `sau. Stack là ${stackText()}, vẫn giảm dần từ đáy lên đỉnh.`,
      { i, stackState: { [st.length - 1]: 'new' } },
      `i = ${i}: đẩy ${i}`,
      vars(),
    );
  }

  while (st.length > 0) {
    const t = st[st.length - 1];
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
  buildTrace,
};

export default monotonicStack;
