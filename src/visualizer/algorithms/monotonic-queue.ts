import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
  CellState,
  StructureItem,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `// Min của mọi cửa sổ độ dài k trên a[0..n-1] trong O(n)
vector<int> slidingMin(const vector<int>& a, int k) {
    int n = a.size();
    deque<int> dq;      // lưu chỉ số; a[] tăng dần từ đầu tới cuối
    vector<int> res;
    for (int i = 0; i < n; i++) {
        // Bật đầu: chỉ số đã rời cửa sổ [i - k + 1, i]
        while (!dq.empty() && dq.front() <= i - k)
            dq.pop_front();
        // Bật cuối: phần tử >= a[i] không bao giờ còn là min
        while (!dq.empty() && a[dq.back()] >= a[i])
            dq.pop_back();
        dq.push_back(i);
        // Từ khi đủ k phần tử, đầu deque là min của cửa sổ
        if (i >= k - 1)
            res.push_back(a[dq.front()]);
    }
    return res;
}
// Max cửa sổ: đổi điều kiện bật cuối thành a[dq.back()] <= a[i]`;

const A = [4, 2, 12, 3, 8, 5, 7, 1, 6, 9];
const K = 3;

/** Đánh dấu riêng cho một bước. */
interface Marks {
  /** Chỉ số đang so sánh với a[i] (dq.back()). */
  cmp?: number;
  /** Chỉ số vừa bị bật khỏi deque. */
  popped?: number;
  /** Chỉ số vừa được đẩy vào deque. */
  pushed?: number;
  /** Cột vừa ghi kết quả. */
  wrote?: number;
  /** Có tô cửa sổ hiện tại hay không. */
  window?: boolean;
}

function buildTrace(): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };

  const n = A.length;
  const dq: number[] = [];
  const res: number[] = [];
  /** minAt[i] = min cửa sổ kết thúc tại i (null nếu chưa có). */
  const minAt: (number | null)[] = new Array<number | null>(n).fill(null);
  const steps: TraceStep[] = [];
  let i = -1;

  const snap = (line: number | number[], description: string, m: Marks): void => {
    const lo = Math.max(0, i - K + 1);
    const aCells: BoardCell[] = A.map((v, j) => {
      let st: CellState = 'default';
      if (m.window && i >= 0 && j >= lo && j <= i) st = 'window';
      if (j === i) st = 'active';
      if (j === m.cmp) st = 'compare';
      if (j === m.popped) st = 'muted';
      return { value: String(v), state: st };
    });
    const dqCells: BoardCell[] = A.map((v, j) => {
      const inside = dq.includes(j);
      if (j === m.popped) return { value: String(v), state: 'muted' };
      if (!inside) return { value: '' };
      let st: CellState = 'default';
      if (j === dq[0]) st = 'selected';
      if (j === m.cmp) st = 'compare';
      if (j === m.pushed) st = 'swap';
      return { value: String(v), state: st };
    });
    const minCells: BoardCell[] = minAt.map((v, j) => ({
      value: v === null ? '' : String(v),
      state: j === m.wrote ? 'swap' : v === null ? 'default' : 'sorted',
    }));
    const aPtr: BoardPointer[] = [];
    if (i >= 0) {
      if (i - K + 1 >= 0 && i - K + 1 !== i) aPtr.push({ index: i - K + 1, label: 'l' });
      aPtr.push({ index: i, label: 'i' });
    }
    const dqPtr: BoardPointer[] = [];
    if (dq.length > 0) {
      dqPtr.push({ index: dq[0], label: 'đầu' });
      if (dq.length > 1) dqPtr.push({ index: dq[dq.length - 1], label: 'cuối' });
    }
    const items: StructureItem[] = dq.map((j) => ({
      label: `${j} (a=${A[j]})`,
      state: j === m.pushed ? 'new' : j === m.cmp ? 'active' : 'default',
    }));
    if (m.popped !== undefined) {
      const item: StructureItem = {
        label: `${m.popped} (a=${A[m.popped]})`,
        state: 'removed',
      };
      // Phần tử bị bật đầu hiện ở đầu, bị bật cuối hiện ở cuối.
      if (m.popped < (dq[0] ?? Infinity)) items.unshift(item);
      else items.push(item);
    }
    const variables: Record<string, string> = { k: String(K) };
    if (i >= 0) {
      variables.i = String(i);
      variables['a[i]'] = String(A[i]);
      variables['i - k'] = String(i - K);
    }
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [{ kind: 'queue', title: 'deque<int> dq (chỉ số)', items }],
      variables,
      board: {
        rows: [
          { label: 'a', cells: aCells, pointers: aPtr },
          { label: 'dq', cells: dqCells, pointers: dqPtr },
          { label: 'min', cells: minCells },
        ],
        colLabels: A.map((_, j) => String(j)),
        caption:
          'Hàng dq ghi giá trị tại các chỉ số đang nằm trong deque, hàng min ghi min của cửa sổ kết thúc tại cột đó',
      },
    });
  };

  snap(
    L('deque<int> dq;'),
    `Dãy a có ${n} số, cửa sổ độ dài k = ${K}. Deque lưu chỉ số của các phần tử còn có thể là min. ` +
      'Giá trị a tại các chỉ số đó tăng dần từ đầu tới cuối, nên đầu deque luôn là min của cửa sổ.',
    {},
  );

  for (i = 0; i < n; i++) {
    const lo = i - K + 1;
    snap(
      L('for (int i = 0'),
      lo >= 0
        ? `i = ${i}, a[${i}] = ${A[i]}. Cửa sổ đang xét là a[${lo}..${i}].`
        : `i = ${i}, a[${i}] = ${A[i]}. Chưa đủ ${K} phần tử nên chưa có cửa sổ hoàn chỉnh.`,
      { window: true },
    );

    // Bật đầu: chỉ số quá cũ.
    while (dq.length > 0 && dq[0] <= i - K) {
      const j = dq.shift() as number;
      snap(
        L('dq.pop_front()'),
        `dq.front() = ${j} ≤ i - k = ${i - K}: chỉ số ${j} đã rời cửa sổ [${lo}, ${i}], ` +
          `nên a[${j}] = ${A[j]} không còn được tính dù nó nhỏ. Bật khỏi đầu deque.`,
        { window: true, popped: j },
      );
    }
    if (dq.length > 0 && i >= K) {
      snap(
        L('dq.front() <= i - k'),
        `dq.front() = ${dq[0]} > i - k = ${i - K}: phần tử đầu vẫn nằm trong cửa sổ, không bật đầu.`,
        { window: true },
      );
    }

    // Bật cuối: phần tử kém hơn a[i].
    while (dq.length > 0 && A[dq[dq.length - 1]] >= A[i]) {
      const j = dq[dq.length - 1];
      snap(
        L('a[dq.back()] >= a[i]'),
        `So sánh cuối deque: a[${j}] = ${A[j]} ≥ a[${i}] = ${A[i]}.`,
        { window: true, cmp: j },
      );
      dq.pop();
      snap(
        L('dq.pop_back()'),
        `Bật ${j} khỏi cuối: a[${i}] = ${A[i]} vừa nhỏ hơn hoặc bằng vừa ở lại cửa sổ lâu hơn, ` +
          `nên a[${j}] = ${A[j]} sẽ không bao giờ là min nữa.`,
        { window: true, popped: j },
      );
    }
    if (dq.length > 0) {
      const j = dq[dq.length - 1];
      snap(
        L('a[dq.back()] >= a[i]'),
        `a[${j}] = ${A[j]} < a[${i}] = ${A[i]}: phần tử cuối nhỏ hơn nên giữ lại, dừng bật cuối.`,
        { window: true, cmp: j },
      );
    }

    dq.push(i);
    snap(
      L('dq.push_back(i)'),
      dq.length === 1
        ? `Đẩy ${i} vào deque (đang rỗng). Lúc này a[${i}] = ${A[i]} là ứng viên duy nhất.`
        : `Đẩy ${i} vào cuối deque. Các giá trị trong deque là ${dq.map((j) => A[j]).join(' < ')}, vẫn tăng dần.`,
      { window: true, pushed: i },
    );

    if (i >= K - 1) {
      const v = A[dq[0]];
      res.push(v);
      minAt[i] = v;
      snap(
        [L('if (i >= k - 1)'), L('res.push_back')],
        `Cửa sổ a[${lo}..${i}] đã đủ ${K} phần tử: min = a[dq.front()] = a[${dq[0]}] = ${v}.`,
        { window: true, wrote: i },
      );
    }
  }
  i = n;

  // Kiểm tra lại bằng cách duyệt trâu.
  const brute: number[] = [];
  for (let s = 0; s + K <= n; s++) brute.push(Math.min(...A.slice(s, s + K)));
  if (brute.join(',') !== res.join(',')) throw new Error('sai kết quả');

  i = -1;
  snap(
    L('return res'),
    `Xong: min của ${res.length} cửa sổ là ${res.join(', ')}. Mỗi chỉ số được đẩy vào và bật ra ` +
      `deque nhiều nhất một lần, nên tổng thời gian là O(n) thay vì O(n × k).`,
    {},
  );
  return steps;
}

const monotonicQueue: AlgorithmVisualization = {
  id: 'monotonic-queue',
  title: 'Hàng đợi hai đầu đơn điệu (min/max cửa sổ trượt)',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace,
};

export default monotonicQueue;
