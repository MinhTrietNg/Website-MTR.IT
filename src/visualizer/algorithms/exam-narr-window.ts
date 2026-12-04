/**
 * Kho đề, bài "Dãy đẹp" (subtask 4): hai con trỏ giữ cửa sổ
 * có số nghịch thế không quá k, cộng dp trên cả dải bằng tổng tiền tố.
 *
 * Bước nhảy so với subtask 3: không xét từng cặp (l, r). Bỏ phần tử ở đầu trái
 * không làm tăng số nghịch thế, nên các đầu trái hợp lệ của r là một dải liền
 * từ l tới r, và l chỉ tiến.
 */
import type { AlgorithmVisualization, BoardCell, BoardView, CellState, TraceStep } from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `// bit: cây Fenwick đếm số phần tử trong cửa sổ theo hạng rk (giá trị đã nén)
vector<int> dp(n + 1, 0), pref(n + 2, 0);   // pref[i]: tổng dp[0..i-1]
dp[0] = 1;
pref[1] = 1;
long long inv = 0;                    // số nghịch thế trong cửa sổ [l..r]
int l = 1;
for (int r = 1; r <= n; r++) {
    inv += (r - l) - bit.query(rk[r]);    // số phần tử đang có lớn hơn a[r]
    bit.add(rk[r], 1);
    while (inv > k) {                     // quá k lần tráo: bỏ a[l]
        bit.add(rk[l], -1);
        inv -= bit.query(rk[l] - 1);      // số phần tử còn lại nhỏ hơn a[l]
        l++;
    }
    dp[r] = (pref[r] - pref[l - 1] + MOD) % MOD;   // dp[l-1] + ... + dp[r-1]
    pref[r + 1] = (pref[r] + dp[r]) % MOD;
}
cout << dp[n] << '\\n';`;

/** Dãy mẫu có giá trị trùng nhau để thấy phép so sánh hẳn. */
const SAMPLE_A = [2, 4, 1, 3, 3, 2];
const SAMPLE_K = 2;

/**
 * Sinh trace cho dãy `A` (đánh số từ 1 trong mô tả) và ngưỡng `K`. Tách tham số
 * để test đối chiếu dp[n] với cách thử mọi cách cắt; trang chỉ dùng dữ liệu mẫu.
 * Dữ liệu nhỏ nên không cần lấy dư.
 */
export function traceFor(A: readonly number[], K: number): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const LN = {
    init: [
      L('vector<int> dp'),
      L('dp[0] = 1;'),
      L('pref[1] = 1;'),
      L('long long inv = 0;'),
      L('int l = 1;'),
    ],
    add: [L('inv += (r - l)'), L('bit.add(rk[r], 1);')],
    remove: [L('while (inv > k)'), L('bit.add(rk[l], -1);'), L('inv -= bit.query'), L('l++;')],
    dp: [L('dp[r] = (pref[r]'), L('pref[r + 1] = ')],
    out: L('cout << dp[n]'),
  };

  const n = A.length;
  const a = [0, ...A];
  const dp: (number | null)[] = new Array<number | null>(n + 1).fill(null);
  const pref: (number | null)[] = new Array<number | null>(n + 2).fill(null);
  dp[0] = 1;
  pref[0] = 0;
  pref[1] = 1;
  let inv = 0;
  let l = 1;
  let r = 0;

  const steps: TraceStep[] = [];
  const num = (v: number | null, state: CellState = 'default'): BoardCell =>
    v === null ? { value: '·', state: 'muted' } : { value: String(v), state };
  const board = (
    aMarks: Record<number, CellState>,
    dpMarks: Record<number, CellState>,
    prefMarks: Record<number, CellState>,
  ): BoardView => {
    const cols = Array.from({ length: n + 2 }, (_, i) => i);
    const aCell = (i: number): BoardCell => {
      if (i === 0 || i > n) return { value: '·', state: 'muted' };
      const inWin = r > 0 && i >= l && i <= r;
      return { value: String(a[i]), state: aMarks[i] ?? (inWin ? 'window' : 'default') };
    };
    return {
      rows: [
        {
          label: 'a',
          cells: cols.map(aCell),
          pointers: r > 0 ? [{ index: l, label: 'l' }, { index: r, label: 'r' }] : [],
        },
        { label: 'dp', cells: cols.map((i) => num(i <= n ? dp[i] : null, dpMarks[i])) },
        { label: 'pref', cells: cols.map((i) => num(pref[i], prefMarks[i])) },
      ],
      colLabels: cols.map(String),
      caption: 'Ô sáng ở hàng a là cửa sổ a[l..r]',
    };
  };
  const push = (line: number | number[], description: string, b: BoardView): void => {
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: { k: String(K), r: r > 0 ? String(r) : '-', l: String(l), inv: String(inv) },
      board: b,
    });
  };
  const ask = (prompt: string, choices: string[], answer: number, explain: string): void => {
    steps[steps.length - 1].predict = { prompt, choices, answer, explain };
  };
  const win = (from: number, to: number): string => a.slice(from, to + 1).join(', ');

  push(
    LN.init,
    `dp[r]: số cách chia r phần tử đầu thành các đoạn đẹp, dp[0] = 1. Đoạn đẹp khi số ` +
      `nghịch thế không quá k = ${K}. Cửa sổ đang rỗng, l = 1.`,
    board({}, { 0: 'selected' }, {}),
  );

  for (r = 1; r <= n; r++) {
    const old = l <= r - 1 ? win(l, r - 1) : '';
    const bigger: number[] = [];
    for (let j = l; j < r; j++) if (a[j] > a[r]) bigger.push(j);
    const ties = a.slice(l, r).filter((v) => v === a[r]).length;
    inv += bigger.length;
    // Ít trạng thái ô để chú giải gọn, bảng còn chỗ ở màn hẹp.
    const marks: Record<number, CellState> = { [r]: 'swap' };
    for (const j of bigger) marks[j] = 'compare';
    push(
      LN.add,
      (old === ''
        ? `r = ${r}: cửa sổ chỉ có a[${r}] = ${a[r]}, chưa có nghịch thế.`
        : `r = ${r}: thêm a[${r}] = ${a[r]} vào sau (${old}). Có ${bigger.length} số lớn ` +
          `hơn hẳn ${a[r]}${ties > 0 ? ' (số bằng không tính)' : ''}, inv = ${inv}.`),
      board(marks, {}, {}),
    );
    if (r === 3) {
      ask(
        `Thêm a[${r}] = ${a[r]} vào sau cửa sổ (${old}). inv tăng bao nhiêu?`,
        ['0', '1', '2'],
        bigger.length,
        `Nghịch thế mới đều có ${a[r]} đứng sau: đếm các số trong (${old}) lớn hơn ` +
          `${a[r]}, được ${bigger.length}. Fenwick trả lời bằng (r - l) - query(rk[r]).`,
      );
    } else if (r === 5 && ties > 0) {
      ask(
        `Thêm a[${r}] = ${a[r]} vào sau cửa sổ (${old}). inv tăng bao nhiêu?`,
        [String(bigger.length), String(bigger.length + ties), String(r - l)],
        0,
        `Chỉ số lớn hơn hẳn ${a[r]} mới tạo nghịch thế. Số bằng ${a[r]} đứng trước thì ` +
          `không phải tráo, nên inv chỉ tăng ${bigger.length}.`,
      );
    }

    while (inv > K) {
      const smaller: number[] = [];
      for (let j = l + 1; j <= r; j++) if (a[j] < a[l]) smaller.push(j);
      const before = inv;
      inv -= smaller.length;
      const rest = win(l + 1, r);
      const gone = l;
      const rm: Record<number, CellState> = { [gone]: 'muted' };
      for (const j of smaller) rm[j] = 'compare';
      l++;
      push(
        LN.remove,
        `inv = ${before} > k nên bỏ a[${gone}] = ${a[gone]}. Trong (${rest}) có ` +
          `${smaller.length} số nhỏ hơn hẳn ${a[gone]}: inv = ${inv}, l = ${l}.`,
        board(rm, {}, {}),
      );
      if (r === 4 && gone === 1) {
        const greater = a.slice(gone + 1, r + 1).filter((v) => v > a[gone]).length;
        ask(
          `inv = ${before} > k = ${K}. Bỏ a[${gone}] = ${a[gone]} ở đầu cửa sổ thì inv giảm bao nhiêu?`,
          [String(r - gone), String(greater), String(smaller.length)],
          2,
          `${a[gone]} đứng đầu nên mọi nghịch thế của nó ghép với một số đứng sau và nhỏ ` +
            `hơn hẳn: trong (${rest}) có ${smaller.length} số như vậy.`,
        );
      }
    }

    const sum = (pref[r] ?? 0) - (pref[l - 1] ?? 0);
    dp[r] = sum;
    pref[r + 1] = (pref[r] ?? 0) + sum;
    const dm: Record<number, CellState> = { [r]: 'swap' };
    for (let j = l - 1; j <= r - 1; j++) dm[j] = 'selected';
    const terms = [];
    for (let j = l - 1; j <= r - 1; j++) terms.push(dp[j]);
    const idx = [];
    for (let j = l - 1; j <= r - 1; j++) idx.push(`dp[${j}]`);
    const named = idx.length <= 2 ? idx.join(' + ') : `${idx[0]} + ... + ${idx[idx.length - 1]}`;
    push(
      LN.dp,
      (l === r
        ? `Đoạn kết thúc ở ${r} chỉ đẹp khi bắt đầu từ ${l}. `
        : `Mọi đoạn kết thúc ở ${r} và bắt đầu từ ${l} tới ${r} đều đẹp. `) +
        `dp[${r}] = ${named} = pref[${r}] - pref[${l - 1}] = ${pref[r]} - ${pref[l - 1]} = ${sum}.`,
      board({}, dm, { [r]: 'compare', [l - 1]: 'compare', [r + 1]: 'swap' }),
    );
    if (r === 5) {
      ask(
        `Cửa sổ còn a[${l}..${r}]. dp[${r}] bằng bao nhiêu?`,
        [String(sum), String(pref[r]), String(dp[r - 1]), String(sum - (dp[l - 1] ?? 0))],
        0,
        `Đoạn cuối có thể bắt đầu ở mọi l' từ ${l} tới ${r}, nên cộng ` +
          `${terms.join(' + ')} = ${sum}, lấy nhanh bằng hiệu hai ô pref.`,
      );
    }
  }
  r = n;

  push(
    LN.out,
    `In dp[${n}] = ${dp[n]}. Con trỏ l chỉ tiến nên mỗi phần tử vào cửa sổ một lần, ra ` +
      'nhiều nhất một lần.',
    board({}, { [n]: 'selected' }, {}),
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'exam-narr-window',
  title: 'Chia đoạn đẹp: hai con trỏ và tổng tiền tố của dp',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace: () => traceFor(SAMPLE_A, SAMPLE_K),
};

export default viz;
