import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
  BoardRow,
  CellState,
  StructureItem,
  StructureView,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt, inputList } from '../customInput';
import { VIZ_LIMITS } from '../constants';

const code = `const int MAXN = 105, MAXW = 1005;
int n, W;                  // số vật, sức chứa túi
int w[MAXN], v[MAXN];      // khối lượng, giá trị của vật i (đánh số từ 1)
int dp[MAXN][MAXW];        // dp[i][c]: tốt nhất với i vật đầu, sức chứa c

int knapsack() {
    for (int c = 0; c <= W; c++) dp[0][c] = 0;
    for (int i = 1; i <= n; i++) {
        for (int c = 0; c <= W; c++) {
            dp[i][c] = dp[i - 1][c];             // không lấy vật i
            if (c >= w[i])                       // vật i vừa túi: thử lấy
                dp[i][c] = max(dp[i][c], dp[i - 1][c - w[i]] + v[i]);
        }
    }
    return dp[n][W];
}
// Bản một chiều dp[c] là bảng này nén còn một hàng (c chạy ngược).

// Truy vết: đi ngược từ dp[n][W]
vector<int> traceItems() {
    vector<int> chosen;
    int c = W;
    for (int i = n; i >= 1; i--) {
        if (dp[i][c] != dp[i - 1][c]) {  // giá trị đổi: vật i được lấy
            chosen.push_back(i);
            c -= w[i];
        }
    }
    reverse(chosen.begin(), chosen.end());
    return chosen;
}`;

/** 4 vật, sức chứa 7. Tham lam theo v/w lấy vật 4 rồi vật 1 (= 8), sai. */
const SAMPLE_W = [1, 3, 4, 5];
const SAMPLE_V = [1, 4, 5, 7];
const SAMPLE_CAP = 7;

/** Ô nhập "Dữ liệu của em": khối lượng, giá trị từng vật và sức chứa túi. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'w',
      label: 'Khối lượng w[1..n]',
      kind: 'int-list',
      default: SAMPLE_W,
      min: 1,
      max: 12,
      minLength: 1,
      maxLength: 6,
      rangeWhy: 'vì bảng chỉ có các cột sức chứa từ 0 đến 12',
      hint: '1 đến 6 vật, mỗi khối lượng từ 1 đến 12.',
    },
    {
      id: 'v',
      label: 'Giá trị v[1..n]',
      kind: 'int-list',
      default: SAMPLE_V,
      min: 0,
      max: 99,
      minLength: 1,
      maxLength: 6,
      hint: 'Cùng số lượng với w, mỗi giá trị từ 0 đến 99.',
    },
    {
      id: 'W',
      label: 'Sức chứa túi W',
      kind: 'int',
      default: SAMPLE_CAP,
      min: 1,
      max: 12,
      rangeWhy: 'vì mỗi sức chứa từ 0 đến W là một cột của bảng',
      hint: 'Một số nguyên từ 1 đến 12.',
    },
  ],
  check: (d) => {
    if (!Array.isArray(d.w) || !Array.isArray(d.v)) return [];
    const nw = d.w.length;
    const nv = d.v.length;
    if (nw === nv) return [];
    const why = `Mỗi vật cần đúng một cặp (w, v) nên hai ô phải có cùng số lượng; `;
    return [
      { field: 'w', message: `${why}ô này có ${nw} khối lượng, ô giá trị có ${nv} số.` },
      { field: 'v', message: `${why}ô này có ${nv} giá trị, ô khối lượng có ${nw} số.` },
    ];
  },
};

/** "2", "2 và 3", "1, 2 và 3". */
function joinVi(xs: readonly (number | string)[]): string {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}`;
}

type Key = string; // "i,c"
const key = (i: number, c: number): Key => `${i},${c}`;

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
  // Vật đánh số từ 1: ô 0 của WT, VAL bỏ trống.
  const WT = [0, ...inputList(data, 'w', SAMPLE_W)];
  const VAL = [0, ...inputList(data, 'v', SAMPLE_V)];
  const NI = WT.length - 1;
  const CAP = inputInt(data, 'W', SAMPLE_CAP);
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };

  const steps: TraceStep[] = [];
  const dp: (number | null)[][] = Array.from({ length: NI + 1 }, () =>
    new Array<number | null>(CAP + 1).fill(null),
  );
  const path = new Set<Key>(); // ô nằm trên đường truy vết
  const chosen: number[] = [];
  let phase: 'fill' | 'trace' = 'fill';

  const snap = (
    line: number | number[],
    description: string,
    marks: Map<Key, CellState>,
    ptrs: Map<number, BoardPointer[]>,
    variables: Record<string, string>,
    curItem = 0,
  ): void => {
    const rows: BoardRow[] = [];
    for (let i = 0; i <= NI; i++) {
      const cells: BoardCell[] = [];
      for (let c = 0; c <= CAP; c++) {
        const val = dp[i][c];
        let st: CellState = val === null ? 'muted' : 'default';
        if (path.has(key(i, c))) st = 'selected';
        const m = marks.get(key(i, c));
        if (m) st = m;
        cells.push({ value: val === null ? '' : String(val), state: st });
      }
      const row: BoardRow = { label: `dp[${i}]`, cells };
      const ps = ptrs.get(i);
      if (ps && ps.length > 0) row.pointers = ps;
      rows.push(row);
    }
    const items: StructureItem[] = [];
    for (let i = 1; i <= NI; i++) {
      let state: StructureItem['state'] = 'default';
      if (i === curItem) state = 'active';
      else if (phase === 'trace' && chosen.includes(i)) state = 'new';
      items.push({ label: `vật ${i}`, value: `w=${WT[i]} v=${VAL[i]}`, state });
    }
    const structures: StructureView[] = [
      { kind: 'array', title: 'Vật i: khối lượng w[i], giá trị v[i]', items },
    ];
    if (phase === 'trace') {
      structures.push({
        kind: 'list',
        title: 'vector<int> chosen',
        items: chosen.map((x) => ({ label: String(x) })),
      });
    }
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures,
      variables: { W: String(CAP), ...variables },
      board: {
        rows,
        colLabels: Array.from({ length: CAP + 1 }, (_, k) => String(k)),
        caption: 'Cột là sức chứa c. dp[i][c] là giá trị lớn nhất khi chỉ dùng ' +
          'i vật đầu và tổng khối lượng không quá c.',
      },
    });
  };

  const noMarks = new Map<Key, CellState>();
  const noPtrs = new Map<number, BoardPointer[]>();

  // Hàng 0
  for (let c = 0; c <= CAP; c++) dp[0][c] = 0;
  const row0 = new Map<Key, CellState>();
  for (let c = 0; c <= CAP; c++) row0.set(key(0, c), 'swap');
  snap(
    L('dp[0][c] = 0'),
    'Hàng cơ sở: chưa có vật nào (i = 0) thì túi rỗng, giá trị bằng 0 ' +
      'với mọi sức chứa c. Mô phỏng giữ cả bảng hai chiều dp[i][c] để thấy ' +
      'từng hàng; bản một chiều dp[c] trong bài chỉ là bảng này nén còn một hàng.',
    row0,
    noPtrs,
    {},
  );

  let fits = 0; // số ô đã xét mà vật i vừa túi (c >= w[i])
  for (let i = 1; i <= NI; i++) {
    const wi = WT[i];
    const vi = VAL[i];
    snap(
      L('for (int i = 1; i <= n; i++)'),
      `Xét vật ${i}: w[${i}] = ${wi}, v[${i}] = ${vi}. Hàng dp[${i}] chỉ cần hàng ` +
        `dp[${i - 1}] ngay trên, vì mỗi vật chỉ được lấy tối đa một lần.`,
      noMarks,
      noPtrs,
      { i: String(i), 'w[i]': String(wi), 'v[i]': String(vi) },
      i,
    );
    for (let c = 0; c <= CAP; c++) {
      const skip = dp[i - 1][c] as number;
      const vars: Record<string, string> = {
        i: String(i),
        c: String(c),
        'w[i]': String(wi),
        'v[i]': String(vi),
      };
      const marks = new Map<Key, CellState>();
      const ptrs = new Map<number, BoardPointer[]>();
      ptrs.set(i, [{ index: c, label: 'c' }]);
      if (c < wi) {
        dp[i][c] = skip;
        marks.set(key(i - 1, c), 'highlight');
        marks.set(key(i, c), 'swap');
        snap(
          [L('dp[i][c] = dp[i - 1][c];'), L('if (c >= w[i])')],
          `c = ${c} < w[${i}] = ${wi} nên vật ${i} không vừa túi, chỉ có cách không lấy: ` +
            `dp[${i}][${c}] = dp[${i - 1}][${c}] = ${skip}.`,
          marks,
          ptrs,
          { ...vars, 'không lấy': String(skip) },
          i,
        );
        continue;
      }
      const take = (dp[i - 1][c - wi] as number) + vi;
      const best = Math.max(skip, take);
      dp[i][c] = best;
      const takeWins = take > skip;
      marks.set(key(i - 1, c), takeWins ? 'compare' : 'highlight');
      marks.set(key(i - 1, c - wi), takeWins ? 'highlight' : 'compare');
      marks.set(key(i, c), 'swap');
      ptrs.set(i - 1, [
        { index: c - wi, label: `c-${wi}` },
        { index: c, label: 'c' },
      ]);
      let verdict: string;
      if (takeWins) verdict = `lấy vật ${i} có lợi hơn.`;
      else if (take === skip) verdict = 'hai cách bằng nhau, giữ cách không lấy.';
      else verdict = `không lấy vật ${i} có lợi hơn.`;
      snap(
        [L('dp[i][c] = dp[i - 1][c];'), L('dp[i][c] = max(')],
        `c = ${c}. Không lấy vật ${i} thì được dp[${i - 1}][${c}] = ${skip}. ` +
          `Lấy vật ${i} thì còn c - w[${i}] = ${c - wi} sức chứa cho các vật trước, ` +
          `được dp[${i - 1}][${c - wi}] + v[${i}] = ${take}. ` +
          `Vậy dp[${i}][${c}] = ${best}, ${verdict}`,
        marks,
        ptrs,
        { ...vars, 'không lấy': String(skip), 'lấy': String(take) },
        i,
      );
      // Câu hỏi ở ô "có thể lấy" thứ 9, 12, 15, 18: dp[i][c] bằng mấy?
      fits++;
      if (fits % 3 === 0 && fits >= 9) {
        const sameRow = dp[i][c - wi] as number;
        attachPredict(
          steps,
          `Vật ${i} (w = ${wi}, v = ${vi}), c = ${c}. \`dp[${i}][${c}]\` bằng bao nhiêu?`,
          String(best),
          [String(skip), String(take), String(sameRow + vi), String(skip + vi)],
          (fits / 3) % 4,
          `So hai cách: không lấy được dp[${i - 1}][${c}] = ${skip}, lấy được dp[${i - 1}][${c - wi}] + ${vi} = ${take}; ` +
            `lấy max. Phải dùng hàng i - 1 vì mỗi vật chỉ lấy một lần.`,
        );
      }
    }
  }

  const ans = dp[NI][CAP] as number;
  snap(
    L('return dp[n][W]'),
    `Bảng đã đầy. Đáp án ở ô góc dưới phải: dp[${NI}][${CAP}] = ${ans}. ` +
      'Để biết lấy những vật nào, ta đi ngược từ ô này.',
    new Map<Key, CellState>([[key(NI, CAP), 'selected']]),
    noPtrs,
    { 'dp[n][W]': String(ans) },
  );

  // Truy vết
  phase = 'trace';
  let c = CAP;
  path.add(key(NI, c));
  snap(
    L('int c = W;'),
    `Bắt đầu truy vết với c = ${CAP} tại hàng cuối dp[${NI}].`,
    noMarks,
    new Map<number, BoardPointer[]>([[NI, [{ index: c, label: 'c' }]]]),
    { c: String(c) },
  );
  for (let i = NI; i >= 1; i--) {
    const cur = dp[i][c] as number;
    const up = dp[i - 1][c] as number;
    const marks = new Map<Key, CellState>([
      [key(i, c), 'active'],
      [key(i - 1, c), 'compare'],
    ]);
    const ptrs = new Map<number, BoardPointer[]>([
      [i, [{ index: c, label: 'c' }]],
    ]);
    const traceC = c;
    // Câu hỏi truy vết ở vật n - 1: vật này có được lấy không?
    const askTrace = () => {
      if (i !== NI - 1) return;
      const yes = `Lấy vật ${i}, c giảm còn ${traceC - WT[i]}`;
      const no = `Không lấy vật ${i}, c giữ ${traceC}`;
      attachPredict(
        steps,
        `Truy vết tại hàng ${i}, c = ${traceC}. Vật ${i} có được lấy không?`,
        cur !== up ? yes : no,
        [cur !== up ? no : yes],
        1,
        `So dp[${i}][${traceC}] = ${cur} với ô ngay trên dp[${i - 1}][${traceC}] = ${up}: ` +
          'khác nhau nghĩa là giá trị chỉ đạt được khi có vật i, bằng nhau thì không cần vật i.',
      );
    };
    if (cur !== up) {
      const prevC = c;
      chosen.push(i);
      c -= WT[i];
      path.add(key(i - 1, c));
      marks.set(key(i - 1, c), 'highlight');
      ptrs.set(i - 1, [{ index: c, label: 'c' }]);
      snap(
        [
          L('if (dp[i][c] != dp[i - 1][c])'),
          L('chosen.push_back(i)'),
          L('c -= w[i]'),
        ],
        `dp[${i}][${prevC}] = ${cur} khác dp[${i - 1}][${prevC}] = ${up}, ` +
          `tức giá trị này chỉ đạt được khi có vật ${i}. Vậy vật ${i} được lấy. ` +
          `Sức chứa còn lại c = ${prevC} - w[${i}] = ${c}.`,
        marks,
        ptrs,
        { i: String(i), c: String(c) },
        i,
      );
      askTrace();
    } else {
      path.add(key(i - 1, c));
      marks.set(key(i - 1, c), 'highlight');
      snap(
        L('if (dp[i][c] != dp[i - 1][c])'),
        `dp[${i}][${c}] = dp[${i - 1}][${c}] = ${cur}: bỏ vật ${i} vẫn đạt ` +
          `cùng giá trị nên không lấy vật ${i}, c giữ nguyên bằng ${c}.`,
        marks,
        ptrs,
        { i: String(i), c: String(c) },
        i,
      );
      askTrace();
    }
  }

  chosen.reverse();
  const tw = chosen.reduce((s, x) => s + WT[x], 0);
  const tv = chosen.reduce((s, x) => s + VAL[x], 0);
  // Tham lam theo tỉ lệ v/w (bằng nhau thì vật số nhỏ trước) để so với quy hoạch động.
  const order = Array.from({ length: NI }, (_, k) => k + 1).sort(
    (p, q) => VAL[q] * WT[p] - VAL[p] * WT[q] || p - q,
  );
  const picks: number[] = [];
  let room = CAP;
  let greedy = 0;
  for (const i of order) {
    if (WT[i] > room) continue;
    picks.push(i);
    room -= WT[i];
    greedy += VAL[i];
  }
  const pickText =
    picks.length === 0
      ? 'không lấy được vật nào'
      : picks.length <= 2
        ? `lấy ${picks.map((x) => `vật ${x}`).join(' rồi ')}`
        : `lấy các vật ${joinVi(picks)}`;
  const greedyText =
    greedy < ans
      ? `Tham lam theo tỉ lệ v/w sẽ ${pickText} chỉ được ${greedy}, nên cần quy hoạch động.`
      : `Tham lam theo v/w cũng được ${greedy} ở dữ liệu này, nhưng có dữ liệu làm nó sai.`;
  const result =
    (chosen.length > 0
      ? `Kết quả: lấy vật ${joinVi(chosen)}, tổng khối lượng ${tw} ≤ ${CAP}, `
      : 'Kết quả: không lấy vật nào, ') +
    `tổng giá trị ${tv} = dp[${NI}][${CAP}]. ${greedyText}`;
  const tip =
    ' Khi nén còn mảng một chiều dp[c], cho c chạy từ W về w[i] để mỗi vật chỉ dùng một lần.';
  snap(
    L('return chosen'),
    // Lời dẫn quá dài (dữ liệu của em) thì bỏ câu mẹo nén bảng.
    [...result + tip].length <= VIZ_LIMITS.stepDescMax ? result + tip : result,
    noMarks,
    noPtrs,
    { 'dp[n][W]': String(ans) },
  );
  return steps;
}

const knapsack: AlgorithmVisualization = {
  id: 'knapsack',
  title: 'Bài toán cái túi (0/1 và không giới hạn)',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default knapsack;
