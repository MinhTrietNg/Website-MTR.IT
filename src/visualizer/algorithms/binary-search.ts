import type {
  AlgorithmVisualization,
  BoardPointer,
  BoardView,
  CellState,
  StepPrediction,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { buildPrediction } from '../predict';
import { inputInt, inputList } from '../customInput';

const code = `// a[0..n-1] đã sắp xếp tăng dần
int n, a[N];

// Vị trí đầu tiên i có a[i] >= x (trả về n nếu không có)
int lowerBound(int x) {
    int lo = 0, hi = n - 1, ans = n;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) {
            ans = mid;      // mid thỏa, thử tìm tiếp bên trái
            hi = mid - 1;
        } else {
            lo = mid + 1;   // a[mid] < x: bỏ cả nửa trái
        }
    }
    return ans;
}

// Số lần x xuất hiện = (vị trí đầu tiên > x) - (vị trí đầu tiên >= x)
int countEqual(int x) {
    int first = lowerBound(x);
    int last = lowerBound(x + 1);   // với số nguyên: upper_bound(x)
    return last - first;
}`;

/** Mảng ví dụ đã sắp, có giá trị lặp để thấy vì sao cần lower_bound. */
const SAMPLE_A = [1, 3, 3, 4, 7, 7, 7, 9, 12, 15, 15, 20];
const SAMPLE_X = 7;

/** Ô nhập "Dữ liệu của em": mảng đã sắp và số cần đếm. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Mảng a (sắp tăng dần)',
      kind: 'int-list',
      default: SAMPLE_A,
      min: -99,
      max: 99,
      minLength: 2,
      maxLength: 16,
      sorted: { why: 'tìm kiếm nhị phân chỉ đúng trên dãy đã sắp' },
      hint: '2 đến 16 số từ -99 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
    {
      id: 'x',
      label: 'Số cần đếm x',
      kind: 'int',
      default: SAMPLE_X,
      min: -99,
      max: 99,
      hint: 'Một số nguyên từ -99 đến 99.',
    },
  ],
};

function buildTrace(data?: VizInputValues): TraceStep[] {
  const A = inputList(data, 'a', SAMPLE_A);
  const X = inputInt(data, 'x', SAMPLE_X);
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const n = A.length;
  const steps: TraceStep[] = [];

  // Trạng thái đang mô phỏng
  let x = X;
  let lo = -1;
  let hi = -1;
  let mid = -1;
  let ans = -1;
  let inLoop = false;
  let pred: (boolean | undefined)[] = [];
  let first = -1;
  let last = -1;
  let finalRange = false;
  // Câu hỏi đoán trước gắn vào bước được chụp kế tiếp.
  let nextPredict: StepPrediction | undefined;
  let asked = 0;
  const ask = (p: StepPrediction | undefined): void => {
    if (!p) return;
    nextPredict = p;
    asked++;
  };

  const board = (): BoardView => {
    const aCells = A.map((v, i) => {
      let state: CellState = 'default';
      if (finalRange) {
        state = i >= first && i < last ? 'selected' : 'default';
      } else if (inLoop) {
        if (i === mid) state = 'compare';
        else if (i >= lo && i <= hi) state = 'window';
        else state = 'muted';
      } else if (lo >= 0) {
        state = 'muted';
      }
      return { value: String(v), state };
    });
    const ptr: BoardPointer[] = [];
    if (inLoop) {
      if (lo >= 0 && lo < n) ptr.push({ index: lo, label: 'lo' });
      if (hi >= 0 && hi < n) ptr.push({ index: hi, label: 'hi' });
      if (mid >= 0 && mid < n) ptr.push({ index: mid, label: 'mid' });
    }
    const pCells = A.map((_, i) => {
      const p = pred[i];
      let state: CellState = p === undefined ? 'muted' : 'default';
      if (!finalRange && i === ans && ans < n) state = 'selected';
      return { value: p === undefined ? '·' : p ? 'Đ' : 'S', state };
    });
    const ansPtr: BoardPointer[] =
      !finalRange && ans >= 0 && ans < n ? [{ index: ans, label: 'ans' }] : [];
    return {
      rows: [
        { label: 'a', cells: aCells, pointers: ptr },
        { label: 'a≥x?', cells: pCells, pointers: ansPtr },
      ],
      colLabels: A.map((_, i) => String(i)),
      caption: `Tìm vị trí đầu tiên có a[i] ≥ ${x}; Đ/S là kết quả so sánh đã kiểm tra`,
    };
  };

  const show = (v: number): string => (v >= 0 && v <= n ? String(v) : '–');
  const snap = (line: number | number[], description: string): void => {
    const variables: Record<string, string> = { x: String(x) };
    if (lo >= 0 || inLoop) {
      variables.lo = String(lo);
      variables.hi = String(hi);
      variables.mid = mid >= 0 ? String(mid) : '–';
      variables.ans = show(ans);
    }
    if (first >= 0) variables.first = String(first);
    if (last >= 0) variables.last = String(last);
    const predict = nextPredict;
    nextPredict = undefined;
    steps.push({
      ...(predict ? { predict } : {}),
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables,
      board: board(),
    });
  };

  // Kiểm chứng độc lập bằng duyệt tuyến tính
  const linearLB = (v: number): number => {
    const k = A.findIndex((y) => y >= v);
    return k < 0 ? n : k;
  };

  const lowerBound = (v: number, firstCall: boolean): number => {
    x = v;
    pred = [];
    lo = 0;
    hi = n - 1;
    ans = n;
    mid = -1;
    inLoop = true;
    snap(
      L('int lo = 0, hi = n - 1, ans = n;'),
      firstCall
        ? `Gọi lowerBound(${v}). Đáp án nằm trong đoạn [0, ${n - 1}], hoặc bằng ` +
            `n = ${n} khi mọi phần tử đều < ${v}. Vì vậy khởi tạo lo = 0, hi = ${n - 1}, ans = ${n}.`
        : `Gọi lowerBound(${v}) để tìm vị trí đầu tiên có a[i] > ${v - 1}. Bắt đầu lại ` +
            `với cả mảng: lo = 0, hi = ${n - 1}, ans = ${n}.`,
    );
    let iter = 0;
    while (lo <= hi) {
      iter++;
      mid = lo + Math.floor((hi - lo) / 2);
      // Hỏi mid ở vòng 3 của mỗi lần gọi: đoạn còn 2 phần tử nên thấy rõ phép chia
      // làm tròn xuống, và không đứng sát câu hỏi nhánh rẽ ở vòng 1.
      if (iter === 3) {
        ask(
          buildPrediction(
            `Đoạn còn xét là [${lo}, ${hi}]. \`mid\` sẽ bằng mấy?`,
            String(mid),
            [
              String(lo + Math.ceil((hi - lo) / 2)), // làm tròn lên
              String(Math.floor((hi - lo) / 2)), // quên cộng lo
              String(lo + hi), // quên chia 2
            ],
            asked + 1,
          ),
        );
      }
      snap(
        [L('while (lo <= hi)'), L('int mid = lo +')],
        `Đoạn còn xét [${lo}, ${hi}] có ${hi - lo + 1} phần tử. Lấy phần tử giữa: ` +
          `mid = ${lo} + (${hi} - ${lo}) / 2 = ${mid}, a[${mid}] = ${A[mid]}.`,
      );
      // Hỏi nhánh rẽ ở vòng 1 của mỗi lần gọi.
      if (iter === 1) {
        const goLeft = 'ans = mid; hi = mid - 1';
        const goRight = 'lo = mid + 1';
        ask(
          buildPrediction(
            `a[${mid}] = ${A[mid]}, x = ${v}. Lệnh nào chạy tiếp?`,
            A[mid] >= v ? goLeft : goRight,
            [A[mid] >= v ? goRight : goLeft, 'Dừng vòng lặp, trả về mid'],
            asked,
          ),
        );
      }
      if (A[mid] >= v) {
        pred[mid] = true;
        const oldHi = hi;
        ans = mid;
        hi = mid - 1;
        const dup =
          A[mid] === v
            ? ` Dù a[${mid}] bằng đúng ${v}, chưa dừng được vì bên trái có thể còn số ${v} khác.`
            : '';
        snap(
          [L('if (a[mid] >= x)'), L('ans = mid;'), L('hi = mid - 1;')],
          `a[${mid}] = ${A[mid]} ≥ ${v} nên vị trí ${mid} thỏa. Mảng tăng dần nên mọi ô từ ${mid} ` +
            `đến ${oldHi} đều ≥ ${v}. Ghi ans = ${mid} rồi tìm vị trí nhỏ hơn ở bên trái: ` +
            `hi = ${mid} - 1 = ${hi}.${dup}`,
        );
      } else {
        pred[mid] = false;
        const oldLo = lo;
        lo = mid + 1;
        snap(
          [L('if (a[mid] >= x)'), L('lo = mid + 1;')],
          `a[${mid}] = ${A[mid]} < ${v}. Mảng tăng dần nên mọi ô từ ${oldLo} đến ${mid} ` +
            `đều < ${v}, đáp án nằm bên phải: lo = ${mid} + 1 = ${lo}.`,
        );
      }
    }
    mid = -1;
    inLoop = false;
    snap(
      L('return ans;'),
      `lo = ${lo} > hi = ${hi} nên đoạn tìm kiếm rỗng, sau ${iter} lần chia đôi ` +
        `(log₂ ${n} ≈ ${Math.log2(n).toFixed(1).replace('.', ',')}). Mỗi lần lặp, đoạn [lo, hi] ` +
        `giảm ít nhất một nửa nên vòng lặp luôn dừng. Trả về ans = ${ans}` +
        (ans < n ? ` (a[${ans}] = ${A[ans]}).` : ' (không có phần tử nào thỏa).'),
    );
    if (ans !== linearLB(v)) throw new Error(`lowerBound(${v}) sai`);
    return ans;
  };

  snap(
    L('int countEqual(int x)'),
    `Mảng a có ${n} phần tử, đã sắp tăng dần. Cần đếm số lần ${X} xuất hiện mà không ` +
      `duyệt cả mảng. Ta tìm vị trí đầu tiên ≥ ${X} và vị trí đầu tiên > ${X} bằng tìm ` +
      `kiếm nhị phân, mỗi lần mất O(log n).`,
  );
  first = lowerBound(X, true);
  snap(
    L('int first = lowerBound(x);'),
    `first = ${first}: các ô bên trái vị trí ${first} đều < ${X}. Tiếp theo tìm vị ` +
      `trí đầu tiên > ${X}. Với số nguyên, a[i] > ${X} tương đương a[i] ≥ ${X + 1}, nên ` +
      `gọi lại cùng hàm với x + 1 = ${X + 1}.`,
  );
  last = lowerBound(X + 1, false);
  x = X;
  pred = [];
  lo = -1;
  hi = -1;
  ans = -1;
  finalRange = true;
  const cnt = last - first;
  const direct = A.filter((v) => v === X).length;
  if (cnt !== direct) throw new Error('countEqual sai');
  snap(
    L('return last - first;'),
    (cnt > 0
      ? `Các ô từ first = ${first} đến last - 1 = ${last - 1} đều bằng ${X}, nên ${X} xuất ` +
        `hiện last - first = ${last} - ${first} = ${cnt} lần. `
      : `first = last = ${first} nên ${X} không có trong mảng: last - first = 0. `) +
      `Hai lần tìm kiếm tốn khoảng ` +
      `2 × log₂ n phép so sánh, còn duyệt cả mảng cần ${n}. Số phần tử có giá trị trong ` +
      `[u, v] là lowerBound(v + 1) - lowerBound(u).`,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'binary-search',
  title: 'Tìm kiếm nhị phân',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default viz;
