import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
  BoardView,
  CellState,
  TraceStep,
  VizInputIssue,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt, inputList, inputTuples } from '../customInput';

const code = `const int N = 1005;
int n, m;
long long a[N], pre[N];   // một chiều: pre[0] = 0
int g[N][N];              // hai chiều: lưới g[i][j] (bài viết là a[i][j])
long long P[N][N];        // P[i][j] = tổng các ô (1,1)..(i,j); hàng 0, cột 0 bằng 0

// ===== Một chiều =====
void build1() {
    for (int i = 1; i <= n; i++) pre[i] = pre[i - 1] + a[i];
}
long long sum1(int l, int r) {     // tổng a[l..r], O(1)
    return pre[r] - pre[l - 1];
}

// ===== Hai chiều =====
void build2() {
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++)
            P[i][j] = g[i][j]
                    + P[i - 1][j]        // phần phía trên
                    + P[i][j - 1]        // phần bên trái
                    - P[i - 1][j - 1];   // phần chung bị cộng hai lần
}
long long query(int x1, int y1, int x2, int y2) {
    long long s = P[x2][y2];       // cả hình (1,1)..(x2,y2)
    s -= P[x1 - 1][y2];            // bỏ dải phía trên hàng x1
    s -= P[x2][y1 - 1];            // bỏ dải bên trái cột y1
    s += P[x1 - 1][y1 - 1];        // góc trên trái bị trừ hai lần
    return s;
}`;

/** Mảng một chiều (đánh số từ 1), mở rộng ví dụ 3 1 4 1 5 của bài. */
const SAMPLE_ARR = [3, 1, 4, 1, 5, 9, 2];
/** Truy vấn một chiều [l, r]; truy vấn 2 có l = 1 nên dùng tới pre[0]. */
const SAMPLE_QUERIES_1D: [number, number][] = [
  [2, 4],
  [1, 5],
];

/** Lưới 6x6 (đánh số từ 1 khi tính toán). */
const SAMPLE_GRID = [
  [3, 1, 4, 1, 5, 9],
  [2, 6, 5, 3, 5, 8],
  [9, 7, 9, 3, 2, 3],
  [8, 4, 6, 2, 6, 4],
  [3, 3, 8, 3, 2, 7],
  [9, 5, 0, 2, 8, 8],
];
const N = 6;
/** Truy vấn: [x1, y1, x2, y2]. Truy vấn 2 chạm biên hàng 0. */
const SAMPLE_QUERIES_2D: [number, number, number, number][] = [
  [2, 2, 4, 5],
  [1, 3, 6, 4],
];

/**
 * Ô nhập "Dữ liệu của em": mảng một chiều với một truy vấn [l, r], lưới 2D
 * 6 × 6 với một truy vấn hình chữ nhật.
 */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Mảng a (a[1] đến a[n])',
      kind: 'int-list',
      default: SAMPLE_ARR,
      min: -99,
      max: 99,
      minLength: 3,
      maxLength: 12,
      hint: '3 đến 12 số từ -99 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
    {
      id: 'l',
      label: 'Truy vấn: l',
      kind: 'int',
      default: SAMPLE_QUERIES_1D[0][0],
      min: 1,
      max: 12,
      rangeWhy: 'vì mảng a đánh số từ 1',
      hint: 'Đầu đoạn, 1 ≤ l ≤ r.',
    },
    {
      id: 'r',
      label: 'Truy vấn: r',
      kind: 'int',
      default: SAMPLE_QUERIES_1D[0][1],
      min: 1,
      max: 12,
      rangeWhy: 'vì mảng a có tối đa 12 phần tử',
      hint: 'Cuối đoạn, r ≤ n (số phần tử của a).',
    },
    {
      id: 'g',
      label: `Lưới g (${N} hàng, mỗi hàng ${N} số)`,
      kind: 'int-tuples',
      size: N,
      noun: 'hàng',
      default: SAMPLE_GRID,
      min: 0,
      max: 9,
      rangeWhy: 'vì ô của bảng P phải chứa được tổng cả lưới, số một chữ số giữ tổng không quá 3 chữ số',
      minLength: N,
      maxLength: N,
      lengthWhy: `vì bảng vẽ sẵn lưới ${N} × ${N} cạnh bảng P cùng cỡ`,
      hint: `Mỗi dòng một hàng của lưới: ${N} số từ 0 đến 9, cách nhau bằng dấu cách.`,
    },
    {
      id: 'q',
      label: 'Truy vấn hình chữ nhật: x1 y1 x2 y2',
      kind: 'int-list',
      default: SAMPLE_QUERIES_2D[0],
      min: 1,
      max: N,
      rangeWhy: `vì lưới có ${N} hàng và ${N} cột, đánh số từ 1`,
      minLength: 4,
      maxLength: 4,
      lengthWhy: 'vì hình chữ nhật cho bằng hai góc: hàng x1, cột y1 và hàng x2, cột y2',
      hint: 'Bốn số: góc trên trái (x1, y1) rồi góc dưới phải (x2, y2); x là hàng, y là cột.',
    },
  ],
  check: (v) => {
    const issues: VizInputIssue[] = [];
    const { a, l, r, q } = v;
    if (Array.isArray(q) && q.length === 4) {
      const [x1, y1, x2, y2] = q;
      if (x1 > x2) {
        issues.push({
          field: 'q',
          message: `x1 phải ≤ x2 để hình chữ nhật có ít nhất một hàng; đang có x1 = ${x1} > x2 = ${x2}.`,
        });
      } else if (y1 > y2) {
        issues.push({
          field: 'q',
          message: `y1 phải ≤ y2 để hình chữ nhật có ít nhất một cột; đang có y1 = ${y1} > y2 = ${y2}.`,
        });
      }
    }
    if (Array.isArray(a) && typeof r === 'number' && r > a.length) {
      issues.push({
        field: 'r',
        message: `r phải ≤ n = ${a.length} vì a chỉ có ${a.length} phần tử, không có a[${r}].`,
      });
    }
    if (typeof l === 'number' && typeof r === 'number' && l > r) {
      issues.push({
        field: 'l',
        message: `l phải ≤ r để đoạn a[l..r] có ít nhất một phần tử; đang có l = ${l} > r = ${r}.`,
      });
    }
    return issues;
  },
};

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

function buildTrace(data?: VizInputValues): TraceStep[] {
  const ARR = inputList(data, 'a', SAMPLE_ARR);
  // Dữ liệu riêng: truy vấn của em, thêm [1, r] khi l > 1 để vẫn thấy vai trò pre[0].
  let QUERIES_1D = SAMPLE_QUERIES_1D;
  if (data) {
    const l = inputInt(data, 'l', 1);
    const r = inputInt(data, 'r', ARR.length);
    QUERIES_1D = l > 1 ? [[l, r], [1, r]] : [[l, r]];
  }
  const GRID = inputTuples(data, 'g', N, SAMPLE_GRID);
  // Truy vấn 2D của em, thêm bản bắt đầu từ hàng 1 khi x1 > 1 để vẫn thấy vai trò hàng 0.
  let QUERIES = SAMPLE_QUERIES_2D;
  if (data) {
    const [x1, y1, x2, y2] = inputList(data, 'q', SAMPLE_QUERIES_2D[0]);
    QUERIES = x1 > 1 ? [[x1, y1, x2, y2], [1, y1, x2, y2]] : [[x1, y1, x2, y2]];
  }
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const steps: TraceStep[] = [];
  const push = (
    line: number | number[],
    description: string,
    board: BoardView,
    variables: Record<string, string>,
  ): void => {
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables,
      board,
    });
  };

  // ================= Phần một chiều =================
  const n1 = ARR.length;
  const pre: (number | null)[] = new Array<number | null>(n1 + 1).fill(null);
  pre[0] = 0;
  const board1 = (
    aSt: Record<number, CellState>,
    pSt: Record<number, CellState>,
    aPtr: BoardPointer[],
    pPtr: BoardPointer[],
  ): BoardView => {
    const aCells: BoardCell[] = [{ value: '', state: 'muted' }];
    for (let i = 1; i <= n1; i++) {
      aCells.push({ value: String(ARR[i - 1]), state: aSt[i] ?? 'default' });
    }
    const pCells: BoardCell[] = [];
    for (let i = 0; i <= n1; i++) {
      const v = pre[i];
      pCells.push({
        value: v === null ? '·' : String(v),
        state: pSt[i] ?? (v === null ? 'muted' : 'default'),
      });
    }
    return {
      rows: [
        { label: 'a', cells: aCells, pointers: aPtr },
        { label: 'pre', cells: pCells, pointers: pPtr },
      ],
      colLabels: Array.from({ length: n1 + 1 }, (_, k) => String(k)),
      caption:
        'Phần một chiều. Hàng trên là mảng a (đánh số từ 1), hàng dưới là ' +
        'pre[i] = a[1] + ... + a[i], với pre[0] = 0.',
    };
  };

  push(
    L('long long a[N], pre[N];'),
    `Phần một chiều trước: mảng a có ${n1} phần tử ${ARR.join(', ')}. Ta dựng ` +
      'pre[i] là tổng a[1] đến a[i]. Đặt pre[0] = 0 (tổng của 0 phần tử) để ' +
      'công thức dùng được cả ở đầu mảng.',
    board1({}, { 0: 'swap' }, [], []),
    { n: String(n1) },
  );

  const lineBuild1 = L('pre[i] = pre[i - 1] + a[i]');
  for (let i = 1; i <= n1; i++) {
    const prev = pre[i - 1] as number;
    pre[i] = prev + ARR[i - 1];
    const tail =
      i === 1
        ? ' Nhờ pre[0] = 0 nên ô đầu không cần xét riêng.'
        : ` Đó là tổng ${i} phần tử đầu.`;
    push(
      lineBuild1,
      `pre[${i}] = pre[${i - 1}] + a[${i}] = ${prev} + ${ARR[i - 1]} = ${pre[i]}.${tail}`,
      board1(
        { [i]: 'active' },
        { [i - 1]: 'compare', [i]: 'swap' },
        [{ index: i, label: 'i' }],
        [{ index: i, label: 'i' }],
      ),
      { i: String(i), 'pre[i]': String(pre[i]) },
    );
    // Câu hỏi ở i = 3: pre[i] bằng mấy?
    if (i === 3) {
      attachPredict(
        steps,
        `Tính tiếp \`pre[${i}] = pre[${i - 1}] + a[${i}]\`. \`pre[${i}]\` bằng bao nhiêu?`,
        String(pre[i]),
        [String(ARR[i - 1]), String(prev), String(prev + (ARR[i] ?? 0))],
        2,
        `pre[${i}] cộng dồn: lấy pre[${i - 1}] = ${prev} (tổng ${i - 1} số đầu) rồi cộng a[${i}] = ${ARR[i - 1]}. Mảng a đánh số từ 1 nên a[${i}] là số thứ ${i}.`,
      );
    }
  }

  const lineSum1 = L('long long sum1(');
  const lineRet1 = L('return pre[r] - pre[l - 1]');
  QUERIES_1D.forEach(([l, r], qi) => {
    const win: Record<number, CellState> = {};
    for (let k = l; k <= r; k++) win[k] = 'window';
    const parts = ARR.slice(l - 1, r);
    const direct = parts.reduce((s, x) => s + x, 0);
    push(
      lineSum1,
      `Truy vấn ${qi + 1}: tổng đoạn a[${l}..${r}] = ${parts.join(' + ')}. ` +
        `Cộng trực tiếp phải cộng ${r - l + 1} số, dùng pre chỉ cần một phép trừ.`,
      board1(win, {}, [
        { index: l, label: 'l' },
        { index: r, label: 'r' },
      ], []),
      { l: String(l), r: String(r) },
    );
    const pr = pre[r] as number;
    const pl = pre[l - 1] as number;
    const res = pr - pl;
    if (res !== direct) throw new Error(`truy vấn một chiều ${qi + 1} sai`);
    const why =
      l === 1
        ? ` Ở đây l = 1 nên dùng pre[0] = 0, không cần if riêng.`
        : ` pre[${r}] chứa a[1..${r}], pre[${l - 1}] chứa ${l === 2 ? 'a[1]' : `a[1..${l - 1}]`}; ` +
          `trừ đi còn đúng a[${l}..${r}].`;
    push(
      lineRet1,
      `Tổng = pre[${r}] - pre[${l - 1}] = ${pr} - ${pl} = ${res}, ` +
        `khớp với cộng trực tiếp.${why}`,
      board1(win, { [r]: 'selected', [l - 1]: 'highlight' }, [
        { index: l, label: 'l' },
        { index: r, label: 'r' },
      ], [
        { index: l - 1, label: 'l-1' },
        { index: r, label: 'r' },
      ]),
      { l: String(l), r: String(r), 'tổng': String(res) },
    );
    // Câu hỏi ở truy vấn một chiều đầu tiên có l > 1.
    if (l > 1 && QUERIES_1D.findIndex(([ll]) => ll > 1) === qi) {
      attachPredict(
        steps,
        `Tổng a[${l}..${r}] tính bằng \`pre[r] - pre[l - 1]\` là bao nhiêu?`,
        String(res),
        [String(pr - (pre[l] as number)), String(pr), String((pre[r - 1] as number) - pl)],
        0,
        `pre[${r}] = ${pr} chứa a[1..${r}]; trừ pre[${l - 1}] = ${pl} (a[1..${l - 1}]) còn đúng a[${l}..${r}]. Trừ pre[${l}] sẽ mất luôn a[${l}].`,
      );
    }
  });

  // ================= Phần hai chiều =================
  const g = (i: number, j: number): number => GRID[i - 1][j - 1];
  // P có hàng 0 và cột 0 bằng 0
  const P: number[][] = Array.from({ length: N + 1 }, () =>
    new Array<number>(N + 1).fill(0),
  );
  const done: boolean[][] = Array.from({ length: N + 1 }, () =>
    new Array<boolean>(N + 1).fill(false),
  );
  const key = (i: number, j: number): string => `${i},${j}`;

  const board2 = (
    aSt: Record<string, CellState>,
    pSt: Record<string, CellState>,
  ): BoardView => {
    const rows = [];
    for (let i = 1; i <= N; i++) {
      const cells: BoardCell[] = [];
      for (let j = 1; j <= N; j++) {
        cells.push({ value: String(g(i, j)), state: aSt[key(i, j)] ?? 'default' });
      }
      for (let j = 1; j <= N; j++) {
        const ok = done[i][j];
        cells.push({
          value: ok ? String(P[i][j]) : '·',
          state: pSt[key(i, j)] ?? (ok ? 'default' : 'muted'),
        });
      }
      rows.push({ label: `i=${i}`, cells });
    }
    const colLabels: string[] = [];
    for (let j = 1; j <= N; j++) colLabels.push(`g·${j}`);
    for (let j = 1; j <= N; j++) colLabels.push(`P·${j}`);
    return {
      rows,
      colLabels,
      caption:
        'Phần hai chiều. Sáu cột trái là lưới g[i][j], sáu cột phải là bảng ' +
        'P[i][j]. Hàng 0 và cột 0 của P bằng 0 nên không vẽ.',
    };
  };

  const snap = (
    line: number | number[],
    description: string,
    aSt: Record<string, CellState>,
    pSt: Record<string, CellState>,
    variables: Record<string, string>,
  ): void => {
    push(line, description, board2(aSt, pSt), variables);
  };

  const formula = [
    L('P[i][j] = g[i][j]'),
    L('+ P[i - 1][j]'),
    L('+ P[i][j - 1]'),
    L('- P[i - 1][j - 1]'),
  ];

  snap(
    L('long long P[N][N];'),
    'Sang hai chiều: lưới g có 6 × 6 ô (bài viết là a[i][j]). Để trả lời nhanh ' +
      'tổng trên một hình chữ nhật, ta tính trước P[i][j] là tổng mọi ô từ góc ' +
      '(1, 1) đến góc (i, j). Hàng 0 và cột 0 của P bằng 0, đóng vai trò như pre[0].',
    {},
    {},
    {},
  );

  // Xây P: hàng 1 gộp một bước, hàng 2 chi tiết từng ô, các hàng sau mỗi bước một hàng
  const rowStep = (i: number, description: string): void => {
    const aSt: Record<string, CellState> = {};
    const pSt: Record<string, CellState> = {};
    for (let j = 1; j <= N; j++) {
      aSt[key(i, j)] = 'active';
      pSt[key(i, j)] = 'swap';
    }
    snap(formula, description, aSt, pSt, { i: String(i), j: '1..6' });
  };
  for (let i = 1; i <= N; i++) {
    for (let j = 1; j <= N; j++) {
      P[i][j] = g(i, j) + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];
      done[i][j] = true;
      if (i !== 2) continue;
      const aSt: Record<string, CellState> = { [key(i, j)]: 'active' };
      const pSt: Record<string, CellState> = { [key(i, j)]: 'swap' };
      pSt[key(i - 1, j)] = 'compare';
      if (j > 1) pSt[key(i, j - 1)] = 'compare';
      if (j > 1) pSt[key(i - 1, j - 1)] = 'highlight';
      const up = P[i - 1][j];
      const left = P[i][j - 1];
      const diag = P[i - 1][j - 1];
      const calc =
        `P[${i}][${j}] = ${g(i, j)} + ${up} + ${left} - ${diag} = ${P[i][j]}`;
      let why: string;
      if (j === 1) {
        why =
          'Ở cột 1, phần bên trái (cột 0) bằng 0 nên chỉ cần lấy tổng phía trên ' +
          `P[1][1] = ${up} cộng thêm g[2][1].`;
      } else if (j === 2) {
        why =
          `P[1][2] (phía trên) và P[2][1] (bên trái) cùng chứa ô (1, 1), nên ô đó bị ` +
          `cộng hai lần. Phải trừ P[1][1] = ${diag} một lần.`;
      } else {
        why =
          `Cộng phía trên P[1][${j}] và bên trái P[2][${j - 1}], trừ phần chung ` +
          `P[1][${j - 1}] bị đếm hai lần.`;
      }
      snap(formula, `${why} ${calc}.`, aSt, pSt, {
        i: String(i),
        j: String(j),
        'P[i][j]': String(P[i][j]),
      });
      // Câu hỏi ở ô (2, 3) và (2, 5): P[i][j] bằng mấy?
      if (j === 3 || j === 5) {
        attachPredict(
          steps,
          `Tính \`P[${i}][${j}]\` từ g[${i}][${j}] = ${g(i, j)}, P trên, P trái và P chéo. Kết quả bằng bao nhiêu?`,
          String(P[i][j]),
          [String(g(i, j) + up + left), String(up + left - diag), String(g(i, j) + up + left + diag)],
          j === 3 ? 1 : 3,
          `P[${i}][${j}] = ${calc.split(' = ')[1]}: ô chéo P[${i - 1}][${j - 1}] = ${diag} nằm trong cả phần trên lẫn phần trái nên bị đếm hai lần, phải trừ một lần.`,
        );
      }
    }
    const vals = P[i].slice(1).join(', ');
    if (i === 1) {
      rowStep(
        1,
        'Hàng 1: phía trên là hàng 0 toàn số 0, nên công thức chỉ còn cộng dồn dọc ' +
          `theo hàng, giống hệt pre ở phần một chiều. P[1][1..6] = ${vals}.`,
      );
    } else if (i > 2) {
      rowStep(
        i,
        `Tính tương tự từng ô của hàng ${i}, mỗi ô mất O(1): P[${i}][1..6] = ${vals}. ` +
          `Ô cuối P[${i}][6] = ${P[i][N]} là tổng của cả ${i} hàng đầu.`,
      );
    }
  }

  let total = 0;
  for (const row of GRID) for (const v of row) total += v;
  if (total !== P[N][N]) throw new Error('P[n][m] sai');
  const allA: Record<string, CellState> = {};
  for (let i = 1; i <= N; i++) {
    for (let j = 1; j <= N; j++) allA[key(i, j)] = 'window';
  }
  snap(
    L('void build2()'),
    `Xong bảng P gồm 36 ô, mỗi ô O(1). Kiểm tra: P[6][6] = ${P[N][N]} đúng bằng ` +
      'tổng cả lưới. Từ giờ mỗi truy vấn hình chữ nhật chỉ cần 4 ô của P.',
    allA,
    { [key(N, N)]: 'selected' },
    {},
  );

  // Trả lời truy vấn bằng bao hàm – loại trừ
  QUERIES.forEach(([x1, y1, x2, y2], qi) => {
    const inRect = (i: number, j: number): boolean =>
      i >= x1 && i <= x2 && j >= y1 && j <= y2;
    // cov[i][j]: số lần ô (i,j) đang được tính trong s
    const cov: number[][] = Array.from({ length: N + 1 }, () =>
      new Array<number>(N + 1).fill(0),
    );
    const addRegion = (r: number, c: number, sign: number): void => {
      for (let i = 1; i <= r; i++) for (let j = 1; j <= c; j++) cov[i][j] += sign;
    };
    const covState = (): Record<string, CellState> => {
      const st: Record<string, CellState> = {};
      for (let i = 1; i <= N; i++) {
        for (let j = 1; j <= N; j++) {
          const c = cov[i][j];
          if (c === 1) st[key(i, j)] = inRect(i, j) ? 'selected' : 'window';
          else if (c < 0) st[key(i, j)] = 'highlight';
          else if (inRect(i, j)) st[key(i, j)] = 'compare';
        }
      }
      return st;
    };
    const used: [number, number][] = [];
    const pState = (cur: [number, number] | null): Record<string, CellState> => {
      const st: Record<string, CellState> = {};
      for (const [r, c] of used) if (r > 0 && c > 0) st[key(r, c)] = 'compare';
      if (cur && cur[0] > 0 && cur[1] > 0) st[key(cur[0], cur[1])] = 'active';
      return st;
    };
    const cells = (x2 - x1 + 1) * (y2 - y1 + 1);
    // Khoảng chỉ số trong lời mô tả: "1" hoặc "1 đến 4".
    const span = (lo: number, hi: number): string => (lo === hi ? `${lo}` : `${lo} đến ${hi}`);
    let direct = 0;
    for (let i = x1; i <= x2; i++) for (let j = y1; j <= y2; j++) direct += g(i, j);
    const vars = (s: string): Record<string, string> => ({
      x1: String(x1),
      y1: String(y1),
      x2: String(x2),
      y2: String(y2),
      s,
    });
    const rectA: Record<string, CellState> = {};
    for (let i = x1; i <= x2; i++) {
      for (let j = y1; j <= y2; j++) rectA[key(i, j)] = 'compare';
    }
    snap(
      L('long long query('),
      `Truy vấn hai chiều ${qi + 1}: tổng hình chữ nhật từ hàng ${x1} đến ${x2}, từ cột ` +
        `${y1} đến ${y2} (${cells} ô được đánh dấu). Cộng trực tiếp tốn ${cells} phép ` +
        'cộng, còn dùng P chỉ cần cộng trừ 4 ô.',
      rectA,
      {},
      vars('–'),
    );

    let s = P[x2][y2];
    addRegion(x2, y2, 1);
    used.push([x2, y2]);
    snap(
      L('long long s = P[x2][y2];'),
      `s = P[${x2}][${y2}] = ${s} là tổng cả hình từ (1, 1) đến (${x2}, ${y2}). Ngoài ` +
        'các ô cần tính, s còn chứa phần thừa phía trên và bên trái, cần bỏ đi.',
      covState(),
      pState([x2, y2]),
      vars(String(s)),
    );

    const top = P[x1 - 1][y2];
    s -= top;
    addRegion(x1 - 1, y2, -1);
    used.push([x1 - 1, y2]);
    snap(
      L('s -= P[x1 - 1][y2];'),
      x1 - 1 === 0
        ? `x1 - 1 = 0 nên P[0][${y2}] = 0, vì không có dải nào phía trên hàng 1. Giá trị s ` +
            `giữ nguyên ${s}. Nhờ hàng 0 toàn số 0 nên không cần if riêng cho biên.`
        : `Trừ dải phía trên (hàng ${span(1, x1 - 1)}, cột ${span(1, y2)}): ` +
            `s = ${s + top} - P[${x1 - 1}][${y2}] (${top}) = ${s}.`,
      covState(),
      pState([x1 - 1, y2]),
      vars(String(s)),
    );

    const left = P[x2][y1 - 1];
    s -= left;
    addRegion(x2, y1 - 1, -1);
    used.push([x2, y1 - 1]);
    const twice = x1 > 1 && y1 > 1;
    snap(
      L('s -= P[x2][y1 - 1];'),
      y1 - 1 === 0
        ? `y1 - 1 = 0 nên P[${x2}][0] = 0, vì không có dải nào bên trái cột 1. Giá trị s ` +
          `giữ nguyên ${s}. Cột 0 toàn số 0 nên cũng không cần if riêng cho biên này.`
        : `Trừ dải bên trái (hàng ${span(1, x2)}, cột ${span(1, y1 - 1)}): ` +
        `s = ${s + left} - P[${x2}][${y1 - 1}] (${left}) = ${s}.` +
        (twice
          ? (x1 - 1 === 1 && y1 - 1 === 1
              ? ' Ô (1, 1)'
              : ` Góc từ (1, 1) đến (${x1 - 1}, ${y1 - 1})`) +
            ' nằm trong cả hai dải nên vừa bị trừ hai lần.'
          : ''),
      covState(),
      pState([x2, y1 - 1]),
      vars(String(s)),
    );

    const corner = P[x1 - 1][y1 - 1];
    s += corner;
    addRegion(x1 - 1, y1 - 1, 1);
    used.push([x1 - 1, y1 - 1]);
    snap(
      L('s += P[x1 - 1][y1 - 1];'),
      twice
        ? `Cộng lại góc bị trừ hai lần: s = ${s - corner} + P[${x1 - 1}][${y1 - 1}] ` +
            `(${corner}) = ${s}. Giờ chỉ còn đúng các ô trong hình chữ nhật.`
        : `P[${x1 - 1}][${y1 - 1}] = 0 vì ô này nằm ở hàng 0 hoặc cột 0, tức không có ` +
            `góc nào bị trừ hai lần. Giá trị s vẫn là ${s}.`,
      covState(),
      pState(null),
      vars(String(s)),
    );
    // Câu hỏi ở truy vấn hai chiều đầu tiên có góc bị trừ hai lần.
    if (twice && QUERIES.findIndex(([a1, b1]) => a1 > 1 && b1 > 1) === qi) {
      const sBefore = s - corner;
      attachPredict(
        steps,
        `s đang là ${sBefore}. Sau \`s += P[x1 - 1][y1 - 1]\`, s bằng bao nhiêu?`,
        String(s),
        [String(sBefore), String(sBefore - corner), String(s + corner)],
        2,
        `Góc P[${x1 - 1}][${y1 - 1}] = ${corner} nằm trong cả dải trên lẫn dải trái nên đã bị trừ hai lần; cộng lại một lần để bù.`,
      );
    }

    if (s !== direct) throw new Error(`truy vấn ${qi + 1} sai`);
    snap(
      L('return s;'),
      `Kết quả truy vấn hai chiều ${qi + 1} là ${s}. Cộng trực tiếp ${cells} ô cũng ` +
        `được ${direct}.` +
        (qi === QUERIES.length - 1
          ? ' Tiền xử lý tốn O(n × m) một lần, sau đó mỗi truy vấn chỉ mất O(1) nhờ công ' +
            'thức P[x2][y2] - P[x1 - 1][y2] - P[x2][y1 - 1] + P[x1 - 1][y1 - 1].'
          : ''),
      covState(),
      pState(null),
      vars(String(s)),
    );
  });

  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'prefix-sums',
  title: 'Mảng cộng dồn (prefix sum) một và hai chiều',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default viz;
