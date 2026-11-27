import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
  BoardRow,
  CellState,
  StructureItem,
  StructureView,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `const int MAXN = 105, MAXW = 1005;
int n, W;                  // số đồ vật, sức chứa túi
int wt[MAXN], val[MAXN];   // trọng lượng, giá trị (đánh số từ 1)
int dp[MAXN][MAXW];        // dp[i][w]: tốt nhất với i đồ đầu, sức chứa w

int knapsack() {
    for (int w = 0; w <= W; w++) dp[0][w] = 0;
    for (int i = 1; i <= n; i++) {
        for (int w = 0; w <= W; w++) {
            dp[i][w] = dp[i - 1][w];             // không chọn đồ i
            if (w >= wt[i])                      // đồ i vừa túi: thử chọn
                dp[i][w] = max(dp[i][w], dp[i - 1][w - wt[i]] + val[i]);
        }
    }
    return dp[n][W];
}

// Truy vết: đi ngược từ dp[n][W]
vector<int> traceItems() {
    vector<int> chosen;
    int w = W;
    for (int i = n; i >= 1; i--) {
        if (dp[i][w] != dp[i - 1][w]) {  // giá trị đổi: đồ i được chọn
            chosen.push_back(i);
            w -= wt[i];
        }
    }
    reverse(chosen.begin(), chosen.end());
    return chosen;
}`;

/** 4 đồ vật, sức chứa 7. Tham lam theo v/w chọn đồ 4 rồi đồ 1 (= 8), sai. */
const WT = [0, 1, 3, 4, 5];
const VAL = [0, 1, 4, 5, 7];
const NI = 4;
const CAP = 7;

type Key = string; // "i,w"
const key = (i: number, w: number): Key => `${i},${w}`;

function buildTrace(): TraceStep[] {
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
      for (let w = 0; w <= CAP; w++) {
        const v = dp[i][w];
        let st: CellState = v === null ? 'muted' : 'default';
        if (path.has(key(i, w))) st = 'selected';
        const m = marks.get(key(i, w));
        if (m) st = m;
        cells.push({ value: v === null ? '' : String(v), state: st });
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
      items.push({ label: `đồ ${i}`, value: `w=${WT[i]} v=${VAL[i]}`, state });
    }
    const structures: StructureView[] = [
      { kind: 'array', title: 'Đồ vật (trọng lượng, giá trị)', items },
    ];
    if (phase === 'trace') {
      structures.push({
        kind: 'list',
        title: 'vector<int> chosen',
        items: chosen.map((c) => ({ label: String(c) })),
      });
    }
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures,
      variables: { n: String(NI), W: String(CAP), ...variables },
      board: {
        rows,
        colLabels: Array.from({ length: CAP + 1 }, (_, k) => String(k)),
        caption: 'Cột là sức chứa w. dp[i][w] là giá trị lớn nhất khi chỉ dùng ' +
          'i đồ đầu và tổng trọng lượng không quá w.',
      },
    });
  };

  const noMarks = new Map<Key, CellState>();
  const noPtrs = new Map<number, BoardPointer[]>();

  // Hàng 0
  for (let w = 0; w <= CAP; w++) dp[0][w] = 0;
  const row0 = new Map<Key, CellState>();
  for (let w = 0; w <= CAP; w++) row0.set(key(0, w), 'swap');
  snap(
    L('dp[0][w] = 0'),
    'Hàng cơ sở: chưa có đồ vật nào (i = 0) thì túi rỗng, giá trị bằng 0 ' +
      'với mọi sức chứa w.',
    row0,
    noPtrs,
    {},
  );

  for (let i = 1; i <= NI; i++) {
    const wi = WT[i];
    const vi = VAL[i];
    snap(
      L('for (int i = 1; i <= n; i++)'),
      `Xét đồ ${i}: nặng ${wi}, giá trị ${vi}. Hàng dp[${i}] chỉ cần hàng ` +
        `dp[${i - 1}] ngay trên, vì mỗi đồ chỉ được chọn tối đa một lần.`,
      noMarks,
      noPtrs,
      { i: String(i), 'wt[i]': String(wi), 'val[i]': String(vi) },
      i,
    );
    for (let w = 0; w <= CAP; w++) {
      const skip = dp[i - 1][w] as number;
      const vars: Record<string, string> = {
        i: String(i),
        w: String(w),
        'wt[i]': String(wi),
        'val[i]': String(vi),
      };
      const marks = new Map<Key, CellState>();
      const ptrs = new Map<number, BoardPointer[]>();
      ptrs.set(i, [{ index: w, label: 'w' }]);
      if (w < wi) {
        dp[i][w] = skip;
        marks.set(key(i - 1, w), 'highlight');
        marks.set(key(i, w), 'swap');
        snap(
          [L('dp[i][w] = dp[i - 1][w];'), L('if (w >= wt[i])')],
          `w = ${w} < ${wi} nên đồ ${i} không vừa túi, chỉ có cách không chọn: ` +
            `dp[${i}][${w}] = dp[${i - 1}][${w}] = ${skip}.`,
          marks,
          ptrs,
          { ...vars, 'không chọn': String(skip) },
          i,
        );
        continue;
      }
      const take = (dp[i - 1][w - wi] as number) + vi;
      const best = Math.max(skip, take);
      dp[i][w] = best;
      const takeWins = take > skip;
      marks.set(key(i - 1, w), takeWins ? 'compare' : 'highlight');
      marks.set(key(i - 1, w - wi), takeWins ? 'highlight' : 'compare');
      marks.set(key(i, w), 'swap');
      ptrs.set(i - 1, [
        { index: w - wi, label: `w-${wi}` },
        { index: w, label: 'w' },
      ]);
      let verdict: string;
      if (takeWins) verdict = `chọn đồ ${i} có lợi hơn.`;
      else if (take === skip) verdict = 'hai cách bằng nhau, giữ cách không chọn.';
      else verdict = `không chọn đồ ${i} có lợi hơn.`;
      snap(
        [L('dp[i][w] = dp[i - 1][w];'), L('dp[i][w] = max(')],
        `w = ${w}. Không chọn đồ ${i} thì được dp[${i - 1}][${w}] = ${skip}. ` +
          `Chọn đồ ${i} thì còn ${w - wi} sức chứa cho các đồ trước, ` +
          `được dp[${i - 1}][${w - wi}] + ${vi} = ${take}. ` +
          `Vậy dp[${i}][${w}] = ${best}, ${verdict}`,
        marks,
        ptrs,
        { ...vars, 'không chọn': String(skip), 'chọn': String(take) },
        i,
      );
    }
  }

  const ans = dp[NI][CAP] as number;
  snap(
    L('return dp[n][W]'),
    `Bảng đã đầy. Đáp án ở ô góc dưới phải: dp[${NI}][${CAP}] = ${ans}. ` +
      'Để biết chọn những đồ nào, ta đi ngược từ ô này.',
    new Map<Key, CellState>([[key(NI, CAP), 'selected']]),
    noPtrs,
    { 'dp[n][W]': String(ans) },
  );

  // Truy vết
  phase = 'trace';
  let w = CAP;
  path.add(key(NI, w));
  snap(
    L('int w = W;'),
    `Bắt đầu truy vết với w = ${CAP} tại hàng cuối dp[${NI}].`,
    noMarks,
    new Map<number, BoardPointer[]>([[NI, [{ index: w, label: 'w' }]]]),
    { w: String(w) },
  );
  for (let i = NI; i >= 1; i--) {
    const cur = dp[i][w] as number;
    const up = dp[i - 1][w] as number;
    const marks = new Map<Key, CellState>([
      [key(i, w), 'active'],
      [key(i - 1, w), 'compare'],
    ]);
    const ptrs = new Map<number, BoardPointer[]>([
      [i, [{ index: w, label: 'w' }]],
    ]);
    if (cur !== up) {
      const prevW = w;
      chosen.push(i);
      w -= WT[i];
      path.add(key(i - 1, w));
      marks.set(key(i - 1, w), 'highlight');
      ptrs.set(i - 1, [{ index: w, label: 'w' }]);
      snap(
        [
          L('if (dp[i][w] != dp[i - 1][w])'),
          L('chosen.push_back(i)'),
          L('w -= wt[i]'),
        ],
        `dp[${i}][${prevW}] = ${cur} khác dp[${i - 1}][${prevW}] = ${up}, ` +
          `tức giá trị này chỉ đạt được khi có đồ ${i}. Vậy đồ ${i} được chọn. ` +
          `Sức chứa còn lại w = ${prevW} - ${WT[i]} = ${w}.`,
        marks,
        ptrs,
        { i: String(i), w: String(w) },
        i,
      );
    } else {
      path.add(key(i - 1, w));
      marks.set(key(i - 1, w), 'highlight');
      snap(
        L('if (dp[i][w] != dp[i - 1][w])'),
        `dp[${i}][${w}] = dp[${i - 1}][${w}] = ${cur}: bỏ đồ ${i} vẫn đạt ` +
          `cùng giá trị nên không chọn đồ ${i}, w giữ nguyên bằng ${w}.`,
        marks,
        ptrs,
        { i: String(i), w: String(w) },
        i,
      );
    }
  }

  chosen.reverse();
  const tw = chosen.reduce((s, c) => s + WT[c], 0);
  const tv = chosen.reduce((s, c) => s + VAL[c], 0);
  snap(
    L('return chosen'),
    `Kết quả: chọn đồ ${chosen.join(' và ')}, tổng nặng ${tw} ≤ ${CAP}, ` +
      `tổng giá trị ${tv} = dp[${NI}][${CAP}]. Tham lam theo tỉ lệ v/w sẽ ` +
      'lấy đồ 4 rồi đồ 1 chỉ được 8, nên cần quy hoạch động. Khi dùng mảng ' +
      'một chiều, duyệt w từ W về 0 để mỗi đồ chỉ dùng một lần (duyệt xuôi ' +
      'là cái túi không giới hạn).',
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
  buildTrace,
};

export default knapsack;
