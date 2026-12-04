import type {
  AlgorithmVisualization,
  BoardRow,
  BoardView,
  CellState,
  StructureView,
  TraceStep,
} from '../types';
import type { VizInputSpec, VizInputValues } from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputList } from '../customInput';

const code = [
  '// Gộp đá: n đống a[1..n], gộp hai đống kề tốn tổng số đá của chúng',
  'int n, a[N];',
  'long long pre[N], dp[N][N];',
  '',
  'long long mergeStones() {',
  '    for (int i = 1; i <= n; i++) pre[i] = pre[i - 1] + a[i];',
  '    for (int i = 1; i <= n; i++) dp[i][i] = 0; // một đống: không tốn',
  '    for (int len = 2; len <= n; len++) {',
  '        for (int l = 1; l + len - 1 <= n; l++) {',
  '            int r = l + len - 1;',
  '            long long s = pre[r] - pre[l - 1]; // lần gộp cuối tốn s',
  '            dp[l][r] = LLONG_MAX;',
  '            for (int k = l; k < r; k++) { // [l..k] và [k+1..r]',
  '                long long cand = dp[l][k] + dp[k + 1][r] + s;',
  '                if (cand < dp[l][r]) dp[l][r] = cand;',
  '            }',
  '        }',
  '    }',
  '    return dp[1][n];',
  '}',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const k = lines.findIndex((l) => l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};

// Năm đống đá (đánh số 1..5 như trong code)
const SAMPLE_A = [3, 1, 4, 2, 5];

/** Ô nhập "Dữ liệu của em": số đá của từng đống, theo thứ tự từ trái sang phải. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Số đá từng đống (a[1] đến a[n])',
      kind: 'int-list',
      default: SAMPLE_A,
      min: 1,
      max: 30,
      rangeWhy: 'vì đống nào cũng có ít nhất 1 viên, và quá 30 thì chi phí trong ô bảng dài hơn 3 chữ số',
      minLength: 2,
      maxLength: 6,
      lengthWhy:
        'vì cần ít nhất 2 đống để có một lần gộp, và bảng dp quá 6 hàng thì không vừa màn hình',
      hint: '2 đến 6 số từ 1 đến 30, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
  ],
};
const INF = Number.POSITIVE_INFINITY;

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

function buildTrace(data?: VizInputValues): TraceStep[] {
  const A = inputList(data, 'a', SAMPLE_A);
  const n = A.length;
  const steps: TraceStep[] = [];
  // Đánh dấu sự kiện đã hỏi để chọn điểm dừng "đoán bước kế".
  let askedS = false;
  let askedUpd = false;
  let askedKeep = false;
  let askedCells = false;
  // dp[l][r] với l, r từ 1; null = chưa tính
  const dp: (number | null)[][] = Array.from({ length: n + 2 }, () =>
    Array.from({ length: n + 2 }, () => null as number | null),
  );
  const best: number[][] = Array.from({ length: n + 2 }, () =>
    Array.from({ length: n + 2 }, () => 0),
  );
  const pre: number[] = new Array<number>(n + 1).fill(0);
  let preShown = 0;

  type Marks = {
    window?: [number, number];
    active?: [number, number];
    compare?: [number, number][];
    swap?: [number, number];
    selected?: [number, number][];
    ptr?: { l: number; r: number; k?: number };
  };

  const fmt = (v: number | null): string =>
    v === null ? '' : v === INF ? '∞' : String(v);

  const board = (m: Marks, caption: string): BoardView => {
    const rows: BoardRow[] = [];
    const aCells = A.map((v, i) => {
      const idx = i + 1;
      let state: CellState = 'default';
      if (m.window && idx >= m.window[0] && idx <= m.window[1]) {
        state = 'window';
      }
      return { value: String(v), state };
    });
    const aRow: BoardRow = { label: 'a', cells: aCells };
    if (m.ptr) {
      const ps = [
        { index: m.ptr.l - 1, label: 'l' },
        { index: m.ptr.r - 1, label: 'r' },
      ];
      if (m.ptr.k !== undefined) ps.push({ index: m.ptr.k - 1, label: 'k' });
      aRow.pointers = ps;
    }
    rows.push(aRow);
    const has = (list: [number, number][] | undefined, l: number, r: number) =>
      !!list && list.some(([x, y]) => x === l && y === r);
    for (let l = 1; l <= n; l++) {
      const cells = [];
      for (let r = 1; r <= n; r++) {
        if (r < l) {
          cells.push({ value: '-', state: 'muted' as CellState });
          continue;
        }
        let state: CellState = 'default';
        if (has(m.selected, l, r)) state = 'selected';
        if (m.active && m.active[0] === l && m.active[1] === r) {
          state = 'active';
        }
        if (has(m.compare, l, r)) state = 'compare';
        if (m.swap && m.swap[0] === l && m.swap[1] === r) state = 'swap';
        cells.push({ value: fmt(dp[l][r]), state });
      }
      rows.push({ label: `dp[${l}]`, cells });
    }
    return {
      rows,
      colLabels: A.map((_, i) => String(i + 1)),
      caption,
    };
  };

  const structs = (): StructureView[] => [
    {
      kind: 'array',
      title: 'pre[] (tổng tiền tố)',
      items: pre.slice(0, preShown + 1).map((v, i) => ({
        label: String(i),
        value: String(v),
      })),
    },
  ];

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
      structures: structs(),
      variables: { ...variables },
      board: board(m, caption),
    });
  };

  // Tổng tiền tố
  for (let i = 1; i <= n; i++) pre[i] = pre[i - 1] + A[i - 1];
  preShown = n;
  snap(
    L('pre[i] = pre[i - 1]'),
    `Tính tổng tiền tố pre[] = [${pre.join(', ')}] để lấy tổng một đoạn ` +
      `bất kỳ trong O(1): tổng a[l..r] = pre[r] - pre[l-1]. ` +
      `Hàng dp[l] cột r sẽ chứa chi phí nhỏ nhất để gộp đoạn [l..r] thành một đống.`,
    {},
    'Bảng dp[l][r]; ô dưới đường chéo (r < l) không dùng',
  );

  for (let i = 1; i <= n; i++) dp[i][i] = 0;
  snap(
    L('dp[i][i] = 0'),
    `Đường chéo: đoạn chỉ có một đống thì không cần gộp nên dp[i][i] = 0. ` +
      `Mọi đoạn dài hơn sẽ được tính từ các đoạn ngắn hơn, ` +
      `vì vậy ta điền bảng theo độ dài tăng dần.`,
    { selected: A.map((_, i) => [i + 1, i + 1] as [number, number]) },
    'Độ dài 1 đã xong',
  );

  for (let len = 2; len <= n; len++) {
    for (let l = 1; l + len - 1 <= n; l++) {
      const r = l + len - 1;
      const s = pre[r] - pre[l - 1];
      dp[l][r] = INF;
      snap(
        [L('int r = l + len - 1'), L('long long s ='), L('LLONG_MAX')],
        `Xét đoạn [${l}..${r}] (độ dài ${len}), tổng s = pre[${r}] - pre[${l - 1}] ` +
          `= ${pre[r]} - ${pre[l - 1]} = ${s}. Dù chia thế nào, lần gộp cuối ` +
          `cùng luôn ghép hai đống có tổng số đá là ${s}, nên luôn tốn ${s}. ` +
          `Khởi tạo dp[${l}][${r}] = ∞ rồi thử mọi điểm chia k.`,
        { window: [l, r], active: [l, r], ptr: { l, r } },
        `Đoạn [${l}..${r}], len = ${len}`,
        { len: String(len), l: String(l), r: String(r), s: String(s) },
      );
      // Hỏi tổng s ở một đoạn độ dài 3 không bắt đầu từ 1 (để pre[l - 1] khác 0).
      if (!askedS && len === 3 && l >= 2) {
        askedS = attachPredict(
          steps,
          `Xét đoạn [${l}..${r}]. Tổng \`s = pre[r] - pre[l - 1]\` bằng mấy?`,
          String(s),
          [String(pre[r] - pre[l]), String(pre[r]), String(pre[r - 1] - pre[l - 1])],
          1,
          `s = pre[${r}] - pre[${l - 1}] = ${pre[r]} - ${pre[l - 1]} = ${s}, ` +
            `tức tổng a[${l}..${r}].`,
        );
      }
      for (let k = l; k < r; k++) {
        const left = dp[l][k] ?? 0;
        const right = dp[k + 1][r] ?? 0;
        const cand = left + right + s;
        const old = dp[l][r] ?? INF;
        const better = cand < old;
        if (better) {
          dp[l][r] = cand;
          best[l][r] = k;
        }
        const vars = {
          len: String(len),
          l: String(l),
          r: String(r),
          k: String(k),
          s: String(s),
          cand: String(cand),
        };
        const head =
          `Chia tại k = ${k}: gộp [${l}..${k}] tốn dp[${l}][${k}] = ${left}, ` +
          `gộp [${k + 1}..${r}] tốn dp[${k + 1}][${r}] = ${right}, cộng thêm lần ` +
          `gộp cuối ${s} được cand = ${left} + ${right} + ${s} = ${cand}. `;
        const tail = better
          ? old === INF
            ? `k = ${k} là cách chia đầu tiên nên dp[${l}][${r}] = ${cand}.`
            : `${cand} < ${fmt(old)} nên cập nhật dp[${l}][${r}] = ${cand}.`
          : `${cand} ≥ ${fmt(old)} nên giữ nguyên dp[${l}][${r}] = ${fmt(old)}.`;
        snap(
          better
            ? [L('long long cand ='), L('if (cand < dp[l][r])')]
            : L('long long cand ='),
          head + tail,
          {
            window: [l, r],
            compare: [
              [l, k],
              [k + 1, r],
            ],
            ...(better ? { swap: [l, r] as [number, number] } : {}),
            active: [l, r],
            ptr: { l, r, k },
          },
          `Đoạn [${l}..${r}], thử k = ${k}`,
          vars,
        );
        const cell = (x: number, y: number) => `dp[${x}][${y}]`;
        if (!askedCells && len === 4 && k === l + 1) {
          askedCells = attachPredict(
            steps,
            `Đoạn [${l}..${r}], thử $k = ${k}$. Hai ô nào được cộng với s để ra \`cand\`?`,
            `${cell(l, k)} + ${cell(k + 1, r)}`,
            [
              `${cell(l, k)} + ${cell(k, r)}`,
              `${cell(l, k - 1)} + ${cell(k, r)}`,
              `${cell(l, k + 1)} + ${cell(k + 1, r)}`,
            ],
            2,
            `Chia tại k thành [${l}..${k}] và [${k + 1}..${r}]: hai đoạn không chung đống nào.`,
          );
        } else if (
          len >= 3 &&
          old !== INF &&
          cand !== old &&
          (better ? !askedUpd : !askedKeep)
        ) {
          const ok = attachPredict(
            steps,
            `Đoạn [${l}..${r}], thử $k = ${k}$. Sau bước này \`dp[${l}][${r}]\` bằng mấy?`,
            String(dp[l][r]),
            [String(better ? old : cand), String(left + right), String(cand + s)],
            better ? 0 : 3,
            `cand = ${left} + ${right} + ${s} = ${cand}; ` +
              (better ? `${cand} < ${fmt(old)} nên cập nhật.` : `${cand} ≥ ${fmt(old)} nên giữ nguyên.`),
          );
          if (better) askedUpd = ok;
          else askedKeep = ok;
        }
      }
    }
    // Tổng kết một đường chéo
    const diag: [number, number][] = [];
    const parts: string[] = [];
    for (let l = 1; l + len - 1 <= n; l++) {
      const r = l + len - 1;
      diag.push([l, r]);
      parts.push(`dp[${l}][${r}] = ${fmt(dp[l][r])} (k = ${best[l][r]})`);
    }
    snap(
      L('for (int len = 2'),
      `Xong mọi đoạn độ dài ${len}: ${parts.join(', ')}. ` +
        (len < n
          ? `Các đoạn độ dài ${len + 1} sẽ dùng những giá trị này.`
          : 'Bảng đã điền xong đường chéo cuối cùng.'),
      { selected: diag },
      `Độ dài ${len} đã xong`,
      { len: String(len) },
    );
  }

  // Dựng lại thứ tự gộp tối ưu từ best[][]
  const plan = (l: number, r: number): string => {
    if (l === r) return String(A[l - 1]);
    const k = best[l][r];
    return `(${plan(l, k)} + ${plan(k + 1, r)})`;
  };
  snap(
    L('return dp[1][n]'),
    `Kết quả: chi phí nhỏ nhất để gộp ${n} đống [${A.join(', ')}] là ` +
      `dp[1][${n}] = ${fmt(dp[1][n])}. Theo các điểm chia tốt nhất, thứ tự gộp là ` +
      `${plan(1, n)}. Độ phức tạp O(n³) vì có O(n²) đoạn và mỗi đoạn thử O(n) điểm chia.`,
    { selected: [[1, n]], window: [1, n] },
    `Đáp án dp[1][${n}] = ${fmt(dp[1][n])}`,
    { ans: fmt(dp[1][n]) },
  );
  return steps;
}

const intervalDp: AlgorithmVisualization = {
  id: 'interval-dp',
  title: 'Quy hoạch động trên đoạn: gộp đá',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default intervalDp;
