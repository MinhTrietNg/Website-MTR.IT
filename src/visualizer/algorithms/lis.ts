import type {
  AlgorithmVisualization,
  BoardPointer,
  BoardRow,
  BoardView,
  CellState,
  StructureView,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputList } from '../customInput';

const code = `int n, a[N], dp[N], par[N];

// Cách 1 - O(n^2): dp[i] = độ dài LIS kết thúc tại a[i]
int lisN2(int &last) {
    last = 0;
    for (int i = 0; i < n; i++) {
        dp[i] = 1; par[i] = -1;
        for (int j = 0; j < i; j++)
            if (a[j] < a[i] && dp[j] + 1 > dp[i]) {
                dp[i] = dp[j] + 1;
                par[i] = j;
            }
        if (dp[i] > dp[last]) last = i;
    }
    return dp[last];
}

// Cách 2 - O(n log n): tails[k] = số cuối nhỏ nhất của dãy tăng dài k + 1
int lisNlogN() {
    vector<int> tails;
    for (int i = 0; i < n; i++) {
        auto it = lower_bound(tails.begin(), tails.end(), a[i]);
        if (it == tails.end()) tails.push_back(a[i]);
        else *it = a[i];  // dãy không giảm: đổi thành upper_bound
    }
    return tails.size();
}

// In một LIS: lần ngược theo par[] từ vị trí last
void trace(int i) {
    if (i < 0) return;
    trace(par[i]);
    cout << a[i] << ' ';
}`;

/** Dãy ví dụ: có số 6 lặp lại và số 4 "đè" vào tails để thấy tails không phải LIS. */
const SAMPLE_A = [5, 2, 8, 6, 3, 6, 9, 7, 4, 10];

/** Ô nhập "Dữ liệu của em": dãy cần tìm LIS. */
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
      maxLength: 10,
      hint: '2 đến 10 số từ 0 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
  ],
};

/** `sub` có là dãy con (giữ thứ tự, không cần liền nhau) của `arr` không. */
function isSubsequence(sub: readonly number[], arr: readonly number[]): boolean {
  let k = 0;
  for (const x of arr) if (k < sub.length && x === sub[k]) k++;
  return k === sub.length;
}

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
  const A = inputList(data, 'a', SAMPLE_A);
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };

  const n = A.length;
  const dp: number[] = new Array<number>(n).fill(0);
  const par: number[] = new Array<number>(n).fill(-2); // -2: chưa tính
  const tails: number[] = [];
  let last = 0;
  const steps: TraceStep[] = [];

  // Trạng thái tô màu cho bước sắp chụp
  let aMark: Record<number, CellState> = {};
  let dpMark: Record<number, CellState> = {};
  let tailMark: Record<number, CellState> = {};
  let aPtr: BoardPointer[] = [];
  let dpPtr: BoardPointer[] = [];
  let tailPtr: BoardPointer[] = [];
  let structures: StructureView[] = [];

  const row = (
    label: string,
    values: string[],
    mark: Record<number, CellState>,
    pointers: BoardPointer[],
  ): BoardRow => ({
    label,
    cells: values.map((v, k) => ({ value: v, state: mark[k] ?? 'default' })),
    pointers: pointers.map((p) => ({ ...p })),
  });

  const board = (): BoardView => ({
    colLabels: A.map((_, k) => String(k)),
    caption: 'Hai cách chạy song song: bảng dp O(n²) và mảng tails O(n log n)',
    rows: [
      row('a', A.map(String), aMark, aPtr),
      row('dp', dp.map((v) => (v === 0 ? '' : String(v))), dpMark, dpPtr),
      row('par', par.map((v) => (v === -2 ? '' : String(v))), dpMark, []),
      row(
        'tails',
        A.map((_, k) => (k < tails.length ? String(tails[k]) : '')),
        tailMark,
        tailPtr,
      ),
    ],
  });

  const snap = (
    line: number | number[],
    description: string,
    variables: Record<string, string>,
  ): void => {
    steps.push({
      line: Array.isArray(line) ? [...line] : line,
      description,
      nodes: {},
      edges: {},
      structures: structures.map((s) => ({
        ...s,
        items: s.items.map((it) => ({ ...it })),
      })),
      variables: { ...variables },
      board: board(),
    });
  };

  const reset = (): void => {
    aMark = {};
    dpMark = {};
    tailMark = {};
    aPtr = [];
    dpPtr = [];
    tailPtr = [];
  };

  const listTails = (): string => `[${tails.join(', ')}]`;

  snap(
    [L('last = 0;'), L('vector<int> tails;')],
    `Dãy a có ${n} số, ta chạy song song hai cách. Cách 1: dp[i] là độ dài dãy con tăng ` +
      'dài nhất kết thúc đúng tại a[i]. Cách 2: tails[k] là số cuối nhỏ nhất có thể của ' +
      'một dãy tăng dài k + 1. Ban đầu tails rỗng.',
    { n: String(n), last: '0', 'tails.size()': '0' },
  );

  for (let i = 0; i < n; i++) {
    // ---- Cách 1: quét mọi j < i ----
    reset();
    aMark[i] = 'active';
    aPtr = [{ index: i, label: 'i' }];
    const cands: number[] = [];
    for (let j = 0; j < i; j++) {
      if (A[j] < A[i]) {
        cands.push(j);
        aMark[j] = 'compare';
      } else {
        aMark[j] = 'muted';
      }
    }
    // chạy đúng như code: dp[j] + 1 > dp[i] mới cập nhật (lấy j nhỏ nhất)
    let best = 1;
    let bestJ = -1;
    for (const j of cands) {
      if (dp[j] + 1 > best) {
        best = dp[j] + 1;
        bestJ = j;
      }
    }
    for (const j of cands) dpMark[j] = 'compare';
    let desc: string;
    if (i === 0) {
      desc = `i = 0: chưa có phần tử nào đứng trước a[0] = ${A[0]}, vòng j không chạy.`;
    } else if (cands.length === 0) {
      desc =
        `i = ${i}: không có a[j] nào (j < ${i}) nhỏ hơn a[${i}] = ${A[i]}, nên ` +
        `${A[i]} không nối được vào sau ai (các ô mờ đều ≥ ${A[i]}).`;
    } else {
      const list =
        cands.length <= 4
          ? cands.map((j) => `a[${j}] = ${A[j]} (dp[${j}] = ${dp[j]})`).join(', ')
          : `${cands.length} số (các ô được tô)`;
      desc =
        `i = ${i}: các số đứng trước và nhỏ hơn a[${i}] = ${A[i]} là ${list}. ` +
        `Nối ${A[i]} vào sau dãy dài nhất trong số đó: chọn j = ${bestJ} vì dp[${bestJ}] = ` +
        `${dp[bestJ]} lớn nhất (nếu bằng nhau thì lấy j nhỏ nhất).`;
    }
    snap(L('if (a[j] < a[i]'), desc, {
      i: String(i),
      'a[i]': String(A[i]),
      last: String(last),
    });
    // Câu hỏi ở i = 2, 6, 9: dp[i] sau vòng j bằng mấy?
    if (i === 2 || i === 6 || i === 9) {
      const prevMax = Math.max(...dp.slice(0, i));
      attachPredict(
        steps,
        `Xét i = ${i}, a[${i}] = ${A[i]}. Sau vòng \`for j\`, \`dp[${i}]\` bằng bao nhiêu?`,
        String(best),
        [String(cands.length + 1), String(best - 1), String(prevMax + 1), String(best + 1)],
        i === 2 ? 1 : i === 6 ? 2 : 0,
        bestJ >= 0
          ? `Chỉ nối được sau a[j] < ${A[i]}; trong số đó dp[${bestJ}] = ${dp[bestJ]} lớn nhất nên dp[${i}] = ${best}. Không phải đếm số phần tử nhỏ hơn.`
          : `Không có a[j] nào nhỏ hơn ${A[i]} đứng trước nên ${A[i]} đứng một mình, dp[${i}] = 1.`,
      );
    }

    dp[i] = best;
    par[i] = bestJ;
    const oldLast = last;
    if (dp[i] > dp[last]) last = i;
    reset();
    aMark[i] = 'active';
    aPtr = [{ index: i, label: 'i' }];
    if (bestJ >= 0) {
      aMark[bestJ] = 'selected';
      dpMark[bestJ] = 'selected';
    }
    dpMark[i] = 'swap';
    dpPtr = [{ index: last, label: 'last' }];
    const lineB: number[] = [bestJ >= 0 ? L('dp[i] = dp[j] + 1;') : L('dp[i] = 1; par[i]')];
    if (last !== oldLast) lineB.push(L('last = i;'));
    desc =
      bestJ >= 0
        ? `dp[${i}] = dp[${bestJ}] + 1 = ${dp[i]}, par[${i}] = ${bestJ}: dãy tăng dài nhất ` +
          `kết thúc ở ${A[i]} đi qua ${A[bestJ]} ngay trước nó.`
        : `dp[${i}] = 1, par[${i}] = -1: ${A[i]} tự đứng một mình thành dãy dài 1.`;
    desc +=
      last !== oldLast
        ? ` dp[${i}] = ${dp[i]} lớn hơn dp[${oldLast}] nên last = ${i}.`
        : i === 0
          ? ' Tạm thời last = 0.'
          : ` Lớn nhất vẫn là dp[${last}] = ${dp[last]}, last giữ nguyên.`;
    snap(lineB, desc, {
      i: String(i),
      'dp[i]': String(dp[i]),
      'par[i]': String(par[i]),
      last: String(last),
    });

    // ---- Cách 2: lower_bound trên tails ----
    let pos = 0;
    while (pos < tails.length && tails[pos] < A[i]) pos++;
    reset();
    aMark[i] = 'active';
    aPtr = [{ index: i, label: 'i' }];
    dpMark[i] = 'highlight';
    for (let k = 0; k < tails.length; k++) tailMark[k] = k < pos ? 'window' : 'muted';
    if (pos < tails.length) tailMark[pos] = 'compare';
    tailPtr = [{ index: pos, label: 'it' }];
    const before = listTails();
    desc =
      pos === 0 && tails.length > 0
        ? `lower_bound tìm số đầu tiên ≥ ${A[i]} trong tails = ${before}: đó là ngay tails[0] = ` +
          `${tails[0]}. Không có số nào < ${A[i]} nên ${A[i]} chỉ mở đầu một dãy dài 1.`
        : pos < tails.length
        ? `lower_bound tìm số đầu tiên ≥ ${A[i]} trong tails = ${before}: đó là tails[${pos}] = ` +
          `${tails[pos]}. Các số trước nó đều < ${A[i]} nên ${A[i]} nối được vào dãy dài ${pos}.`
        : tails.length === 0
          ? `tails đang rỗng nên lower_bound trả về end (vị trí 0).`
          : `Mọi số trong tails = ${before} đều < ${A[i]} nên lower_bound trả về end (vị trí ${pos}), ` +
            `và ${A[i]} nối được vào sau dãy dài nhất hiện có.`;
    snap(L('lower_bound('), desc, {
      i: String(i),
      'a[i]': String(A[i]),
      it: String(pos),
      'tails.size()': String(tails.length),
    });
    // Câu hỏi ở i = 5, 8: lower_bound trả về vị trí nào?
    if (i === 5 || i === 8) {
      let upper = 0;
      while (upper < tails.length && tails[upper] <= A[i]) upper++;
      const endText = `${tails.length} (end)`;
      const posText = pos === tails.length ? endText : String(pos);
      const upperText = upper === tails.length ? endText : String(upper);
      attachPredict(
        steps,
        `tails = ${before}, a[${i}] = ${A[i]}. \`lower_bound\` trả về vị trí nào?`,
        posText,
        [upperText, String(Math.max(pos - 1, 0)), endText, String(pos + 1)],
        i === 5 ? 0 : 1,
        `lower_bound tìm số đầu tiên ≥ ${A[i]} (kể cả bằng), không phải số đầu tiên > ${A[i]} như upper_bound.`,
      );
    }

    const pushed = pos === tails.length;
    const oldVal = pushed ? 0 : tails[pos];
    if (pushed) tails.push(A[i]);
    else tails[pos] = A[i];
    tailMark = {};
    for (let k = 0; k < tails.length; k++) tailMark[k] = 'default';
    tailMark[pos] = 'swap';
    desc = pushed
      ? `push_back(${A[i]}): tails = ${listTails()}, giờ đã có dãy tăng dài ${tails.length}.`
      : `Ghi đè tails[${pos}] từ ${oldVal} thành ${A[i]}. Dãy tăng dài ${pos + 1} giờ có thể kết ` +
        `thúc bằng số nhỏ hơn, dễ nối thêm về sau. tails = ${listTails()}.`;
    desc += ` Để ý: vị trí ${pos} + 1 = ${pos + 1} đúng bằng dp[${i}] = ${dp[i]}.`;
    if (i === 8 && !isSubsequence(tails, A)) {
      desc += ' Nhưng tails = ' + listTails() + ' không phải một dãy con của a.';
    }
    snap(pushed ? L('tails.push_back') : L('*it = a[i]'), desc, {
      i: String(i),
      'a[i]': String(A[i]),
      it: String(pos),
      'tails.size()': String(tails.length),
    });
  }

  // ---- Kết quả hai cách ----
  reset();
  dpMark[last] = 'highlight';
  dpPtr = [{ index: last, label: 'last' }];
  for (let k = 0; k < tails.length; k++) tailMark[k] = 'sorted';
  snap(
    [L('return dp[last]'), L('return tails.size()')],
    `Cả hai cách cho cùng đáp án: dp[last] = dp[${last}] = ${dp[last]} và tails.size() = ` +
      `${tails.length}. Cách 1 tốn O(n²) nhưng giữ được par[] để in dãy; cách 2 chỉ O(n log n).`,
    { last: String(last), 'dp[last]': String(dp[last]), 'tails.size()': String(tails.length) },
  );

  // ---- Truy vết bằng đệ quy trace(last) ----
  const chain: number[] = [];
  for (let v = last; v >= 0; v = par[v]) chain.push(v);
  const stack: string[] = [];
  const out: string[] = [];
  const mkStructs = (): StructureView[] => [
    {
      kind: 'stack',
      title: 'Ngăn xếp đệ quy',
      items: stack.map((s, k) => ({
        label: s,
        state: k === stack.length - 1 ? 'active' : 'default',
      })),
    },
    {
      kind: 'list',
      title: 'Đã in ra',
      items: out.map((s, k) => ({
        label: s,
        state: k === out.length - 1 ? 'new' : 'default',
      })),
    },
  ];
  const visited: number[] = [];
  for (const v of chain) {
    visited.push(v);
    stack.push(`trace(${v})`);
    reset();
    for (const u of visited) aMark[u] = 'window';
    aMark[v] = 'active';
    aPtr = [{ index: v, label: 'i' }];
    dpMark[v] = 'highlight';
    structures = mkStructs();
    snap(
      L('trace(par[i])'),
      `Gọi trace(${v}): a[${v}] = ${A[v]} thuộc LIS. Chưa in ngay vì phải in phần đứng ` +
        `trước nó, nên gọi tiếp trace(par[${v}]) = trace(${par[v]}).`,
      { i: String(v), 'par[i]': String(par[v]) },
    );
  }
  stack.push('trace(-1)');
  reset();
  for (const u of visited) aMark[u] = 'window';
  structures = mkStructs();
  snap(
    L('if (i < 0) return;'),
    `trace(-1): i < 0 nghĩa là đã lần tới đầu dãy, dừng đệ quy và bắt đầu in khi quay lui.`,
    { i: '-1' },
  );
  stack.pop();
  const printed: number[] = [];
  for (let k = chain.length - 1; k >= 0; k--) {
    const v = chain[k];
    out.push(String(A[v]));
    printed.push(v);
    reset();
    for (const u of visited) aMark[u] = 'window';
    for (const u of printed) aMark[u] = 'selected';
    aPtr = [{ index: v, label: 'i' }];
    structures = mkStructs();
    stack.pop();
    const done = k === 0;
    snap(
      L('cout << a[i]'),
      done
        ? `Quay về trace(${v}) và in ${A[v]}. Hoàn tất: một dãy con tăng dài nhất là ` +
          `${out.join(', ')} (độ dài ${out.length}), khớp với dp và tails.`
        : `Quay về trace(${v}) và in a[${v}] = ${A[v]}. Đã in: ${out.join(' ')}.`,
      { i: String(v), 'a[i]': String(A[v]) },
    );
  }
  return steps;
}

const lis: AlgorithmVisualization = {
  id: 'lis',
  title: 'Dãy con tăng dài nhất (LIS): O(n²) và O(n log n)',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default lis;
