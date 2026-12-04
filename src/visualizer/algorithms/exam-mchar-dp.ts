/**
 * Kho đề, bài "Chữ M" (subtask 2): quy hoạch động bốn trạng thái theo đoạn.
 *
 * Bước nhảy so với subtask trâu: thay vì thử mọi bộ ba cây đổi chiều, mỗi cây
 * chỉ giữ bốn số (đang ở đoạn nào của chữ M) và nối từ từng cây đứng trước.
 */
import type {
  AlgorithmVisualization,
  BoardCell,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `vector<int> A(n, 1), D1(n, 0), U2(n, 0), D2(n, 0);
int ans = 0;
for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
        if (h[j] < h[i]) {                 // cây i cao hơn: đi lên
            A[i] = max(A[i], A[j] + 1);
            int m = max(D1[j], U2[j]);     // j là đáy hoặc đang đi lên lần hai
            if (m > 0) U2[i] = max(U2[i], m + 1);
        } else if (h[j] > h[i]) {          // cây i thấp hơn: đi xuống
            int m = max(A[j] >= 2 ? A[j] : 0, D1[j]);
            if (m > 0) D1[i] = max(D1[i], m + 1);
            m = max(U2[j], D2[j]);         // j là đỉnh thứ hai hoặc đang xuống
            if (m > 0) D2[i] = max(D2[i], m + 1);
        }
    }
    ans = max(ans, D2[i]);
}
cout << ans << '\\n';`;

/** Độ cao mẫu: cây 0 cao hơn cây 1 ngay từ đầu, cây 1 và cây 5 cùng độ cao. */
const H = [3, 1, 4, 2, 5, 1];

type StateName = 'A' | 'D1' | 'U2' | 'D2';
const STATES: StateName[] = ['A', 'D1', 'U2', 'D2'];

/** Đánh dấu ô theo "tên hàng:cột". */
type Marks = Record<string, CellState>;

/**
 * Sinh trace cho dãy độ cao `H`. Tách tham số để test đối chiếu `ans` với vét cạn
 * trên nhiều dãy; trang chỉ dùng dữ liệu mẫu.
 */
export function traceFor(H: readonly number[]): TraceStep[] {
  const n = H.length;
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const LN = {
    init: L('vector<int> A(n, 1)'),
    up: L('if (h[j] < h[i])'),
    a: L('A[i] = max(A[i], A[j] + 1)'),
    mUp: L('int m = max(D1[j], U2[j])'),
    u2: L('U2[i] = max(U2[i], m + 1)'),
    down: L('else if (h[j] > h[i])'),
    mDown: L('int m = max(A[j] >= 2'),
    d1: L('D1[i] = max(D1[i], m + 1)'),
    mDown2: L('m = max(U2[j], D2[j])'),
    d2: L('D2[i] = max(D2[i], m + 1)'),
    ans: L('ans = max(ans, D2[i])'),
    out: L('cout << ans'),
  };

  const val: Record<StateName, number[]> = {
    A: new Array<number>(n).fill(1),
    D1: new Array<number>(n).fill(0),
    U2: new Array<number>(n).fill(0),
    D2: new Array<number>(n).fill(0),
  };
  // Dãy cây đạt giá trị tốt nhất của từng trạng thái, để nêu ra chữ M ở bước cuối.
  const chain: Record<StateName, number[][]> = {
    A: H.map((_, i) => [i]),
    D1: H.map(() => []),
    U2: H.map(() => []),
    D2: H.map(() => []),
  };
  let ans = 0;
  let best = -1;

  const steps: TraceStep[] = [];
  const board = (marks: Marks, hMarks: Record<number, CellState>): BoardView => {
    const hCells: BoardCell[] = H.map((v, k) => ({
      value: String(v),
      state: hMarks[k] ?? 'default',
    }));
    const rows = STATES.map((s) => ({
      label: s,
      cells: val[s].map<BoardCell>((v, k) => ({
        value: String(v),
        state: marks[`${s}:${k}`] ?? 'default',
      })),
    }));
    return {
      rows: [{ label: 'h', cells: hCells }, ...rows],
      colLabels: H.map((_, k) => String(k)),
      caption: 'A, U2: đi lên lần 1, 2 · D1, D2: đi xuống lần 1, 2',
    };
  };
  const push = (
    line: number | number[],
    description: string,
    b: BoardView,
    variables: Record<string, string>,
  ): void => {
    steps.push({ line, description, nodes: {}, edges: {}, structures: [], variables, board: b });
  };
  const ask = (prompt: string, choices: string[], answer: number, explain: string): void => {
    steps[steps.length - 1].predict = { prompt, choices, answer, explain };
  };
  /** Ghi `v` vào trạng thái `s` của cây `i` nếu lớn hơn, nối dãy từ `from`. */
  const raise = (s: StateName, i: number, v: number, from: number[]): boolean => {
    if (v <= val[s][i]) return false;
    val[s][i] = v;
    chain[s][i] = [...from, i];
    return true;
  };

  push(
    LN.init,
    'Cây đánh số từ 0 như code. Mỗi cây giữ bốn số: dãy dài nhất kết thúc ở nó khi nó ' +
      'thuộc đoạn A, D1, U2 hoặc D2. Số 0 là chưa có dãy; A khởi tạo 1.',
    board({}, {}),
    { ans: '0' },
  );
  push(
    LN.ans,
    'i = 0: không có cây nào đứng trước nên cây 0 chỉ có A = 1. D2[0] = 0, ans vẫn là 0.',
    board({ 'A:0': 'active' }, { 0: 'active' }),
    { i: '0', ans: '0' },
  );

  for (let i = 1; i < n; i++) {
    for (let j = 0; j < i; j++) {
      const hj = H[j];
      const hi = H[i];
      const marks: Marks = {};
      const hMarks: Record<number, CellState> = { [i]: 'active', [j]: 'compare' };
      const vars = { i: String(i), j: String(j), 'h[j]': String(hj), 'h[i]': String(hi) };
      const head = `h[${j}] = ${hj} ${hj < hi ? '<' : hj > hi ? '>' : '='} h[${i}] = ${hi}`;

      if (hj < hi) {
        const oldA = val.A[i];
        marks[`A:${j}`] = 'compare';
        if (raise('A', i, val.A[j] + 1, chain.A[j])) marks[`A:${i}`] = 'swap';
        const src: StateName = val.D1[j] >= val.U2[j] ? 'D1' : 'U2';
        const m = val[src][j];
        let tail: string;
        if (m > 0) {
          marks[`${src}:${j}`] = 'compare';
          const old = val.U2[i];
          if (raise('U2', i, m + 1, chain[src][j])) marks[`U2:${i}`] = 'swap';
          // Nguồn D1: cây j là đáy. Nguồn U2: cây j đã ở đoạn đi lên sau, chỉ đi tiếp.
          const why = src === 'D1' ? `cây ${j} làm đáy được` : `cây ${j} đang đi lên lần hai`;
          tail =
            `${src}[${j}] = ${m} nên ${why}: ` +
            `U2[${i}] = max(${old}, ${m} + 1) = ${val.U2[i]}.`;
        } else {
          tail = `D1[${j}] và U2[${j}] đều 0, chưa có đáy nên U2[${i}] giữ ${val.U2[i]}.`;
        }
        push(
          m > 0 ? [LN.up, LN.a, LN.mUp, LN.u2] : [LN.up, LN.a, LN.mUp],
          `${head}: đi lên. A[${i}] = max(${oldA}, ${val.A[j]} + 1) = ${val.A[i]}. ${tail}`,
          board(marks, hMarks),
          { ...vars, ans: String(ans) },
        );
        if (i === 4 && j === 3) {
          ask(
            `Cây 3 có \`D1[3]\` = ${m} và cây 4 cao hơn cây 3. Giá trị ${m} + 1 = ${m + 1} ` +
              'được ghi vào hàng nào của cây 4?',
            ['A', 'D1', 'U2', 'D2'],
            2,
            'Cây 3 đang ở đoạn đi xuống đầu. Cây cao hơn nối vào sau biến cây 3 thành đáy ' +
              'và mở đoạn đi lên sau, nên giá trị được ghi vào U2[4].',
          );
        }
      } else if (hj > hi) {
        const peak = val.A[j] >= 2 ? val.A[j] : 0;
        const src1: StateName = peak >= val.D1[j] ? 'A' : 'D1';
        const m1 = Math.max(peak, val.D1[j]);
        let part1: string;
        if (m1 > 0) {
          marks[`${src1}:${j}`] = 'compare';
          const old = val.D1[i];
          if (raise('D1', i, m1 + 1, chain[src1][j])) marks[`D1:${i}`] = 'swap';
          part1 = `${src1}[${j}] = ${m1} nên D1[${i}] = max(${old}, ${m1} + 1) = ${val.D1[i]}.`;
        } else {
          marks[`A:${j}`] = 'compare';
          part1 =
            `A[${j}] = 1, trước cây ${j} chưa có bước đi lên nên nó không làm đỉnh được: ` +
            `D1[${i}] giữ ${val.D1[i]}.`;
        }
        const src2: StateName = val.U2[j] >= val.D2[j] ? 'U2' : 'D2';
        const m2 = val[src2][j];
        let part2 = '';
        if (m2 > 0) {
          marks[`${src2}:${j}`] = 'compare';
          const old = val.D2[i];
          if (raise('D2', i, m2 + 1, chain[src2][j])) marks[`D2:${i}`] = 'swap';
          part2 = ` ${src2}[${j}] = ${m2} nên D2[${i}] = max(${old}, ${m2} + 1) = ${val.D2[i]}.`;
        }
        const usedLines = [LN.down, LN.mDown];
        if (m1 > 0) usedLines.push(LN.d1);
        usedLines.push(LN.mDown2);
        if (m2 > 0) usedLines.push(LN.d2);
        push(usedLines, `${head}: đi xuống. ${part1}${part2}`, board(marks, hMarks), {
          ...vars,
          ans: String(ans),
        });
        if (i === 1 && j === 0) {
          ask(
            'Cây 0 cao hơn cây 1 nhưng `A[0]` = 1. `D1[1]` sẽ bằng bao nhiêu?',
            ['2', '0', '1'],
            1,
            'Đỉnh thứ nhất phải có ít nhất một bước đi lên trước nó, tức A từ 2 trở lên. ' +
              'Cây 0 chỉ có A = 1 nên không mở được đoạn đi xuống, D1[1] giữ 0.',
          );
        } else if (i === 3 && j === 2) {
          ask(
            `Cây 2 (cao ${hj}) có \`A[2]\` = ${m1}, cây 3 thấp hơn. \`D1[3]\` bằng bao nhiêu?`,
            ['2', '1', '3', '0'],
            2,
            `A[2] = ${m1} nên cây 2 làm đỉnh thứ nhất được. Nối cây 3 vào sau đỉnh cho ` +
              `dãy dài thêm 1: D1[3] = ${m1} + 1 = ${m1 + 1}.`,
          );
        } else if (i === 5 && j === 4) {
          ask(
            `Cây 4 có \`U2[4]\` = ${m2}, cây 5 thấp hơn cây 4. \`D2[5]\` bằng bao nhiêu?`,
            [String(m2 + 1), String(m2), String(m2 + 2)],
            0,
            `Cây 4 đang đi lên lần hai nên làm đỉnh thứ hai được. Cây 5 nối vào sau mở ` +
              `đoạn đi xuống cuối: D2[5] = ${m2} + 1 = ${m2 + 1}.`,
          );
        }
      } else {
        push(
          [LN.up, LN.down],
          `${head}: hai cây cùng độ cao không nối được vì cả bốn đoạn đều nghiêm ` +
            'ngặt. Bỏ qua cặp này.',
          board(marks, hMarks),
          { ...vars, ans: String(ans) },
        );
      }
    }
    if (val.D2[i] > ans) {
      ans = val.D2[i];
      best = i;
    }
    push(
      LN.ans,
      val.D2[i] > 0
        ? `Xong cây ${i}: D2[${i}] = ${val.D2[i]} là một chữ M trọn vẹn, ans = ${ans}.`
        : `Xong cây ${i}: D2[${i}] = 0, chưa có chữ M nào kết thúc ở đây nên ans vẫn là ${ans}.`,
      board({ [`D2:${i}`]: val.D2[i] > 0 ? 'selected' : 'active' }, { [i]: 'active' }),
      { i: String(i), ans: String(ans) },
    );
  }

  const picked = best >= 0 ? chain.D2[best] : [];
  if (picked.length !== ans) throw new Error('dãy chữ M không khớp đáp án');
  const hMarks: Record<number, CellState> = {};
  for (const k of picked) hMarks[k] = 'selected';
  push(
    LN.out,
    `In ans = ${ans}: chữ M gồm các cây ${picked.join(', ')}, độ cao ` +
      `${picked.map((k) => H[k]).join(', ')}. Mỗi cặp (j, i) xét một lần: O(N²).`,
    board(best >= 0 ? { [`D2:${best}`]: 'selected' } : {}, hMarks),
    { ans: String(ans) },
  );

  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'exam-mchar-dp',
  title: 'Chữ M: quy hoạch động bốn trạng thái',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace: () => traceFor(H),
};

export default viz;
