import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
  CellState,
  StructureItem,
  TraceStep,
} from '../types';
import type { VizInputSpec, VizInputValues } from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt, inputList } from '../customInput';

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

const SAMPLE_A = [4, 2, 12, 3, 8, 5, 7, 1, 6, 9];
const SAMPLE_K = 3;

/** Ô nhập "Dữ liệu của em": dãy a và độ dài cửa sổ k. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Dãy a',
      kind: 'int-list',
      default: SAMPLE_A,
      min: 0,
      max: 99,
      rangeWhy: 'vì mỗi ô của bảng chỉ vừa hai chữ số',
      minLength: 2,
      maxLength: 12,
      lengthWhy:
        'vì cần ít nhất 2 số để deque có lúc phải so sánh, và quá 12 cột thì bảng không vừa màn hình',
      hint: '2 đến 12 số từ 0 đến 99, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
    {
      id: 'k',
      label: 'Độ dài cửa sổ k',
      kind: 'int',
      default: SAMPLE_K,
      min: 1,
      max: 12,
      rangeWhy: 'vì cửa sổ có ít nhất 1 phần tử và dãy a dài nhiều nhất 12',
      hint: 'Từ 1 tới n (số phần tử của a).',
    },
  ],
  check: (v) => {
    const { a, k } = v;
    if (!Array.isArray(a) || typeof k !== 'number' || k <= a.length) return [];
    return [
      {
        field: 'k',
        message:
          `k phải ≤ n = ${a.length} vì a chỉ có ${a.length} phần tử, ` +
          `không có cửa sổ nào đủ ${k} phần tử.`,
      },
    ];
  },
};

/**
 * Gắn câu hỏi đoán bước kế vào `step`: lọc lựa chọn trùng, chèn đáp án đúng
 * ở vị trí `slot` (lấy dư). Bỏ qua nếu không còn đủ hai lựa chọn.
 */
function askNext(
  step: TraceStep,
  prompt: string,
  correct: string,
  wrong: string[],
  slot: number,
  explain: string,
): void {
  const choices = [...new Set(wrong)].filter((w) => w !== correct).slice(0, 3);
  if (choices.length === 0) return;
  choices.splice(slot % (choices.length + 1), 0, correct);
  step.predict = { prompt, choices, answer: choices.indexOf(correct), explain };
}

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

function buildTrace(data?: VizInputValues): TraceStep[] {
  const A = inputList(data, 'a', SAMPLE_A);
  const K = inputInt(data, 'k', SAMPLE_K);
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

  /** Bước vừa chụp; chỉ trả về khi bước liền trước chưa có câu hỏi. */
  const askable = (): TraceStep | null =>
    steps.length >= 2 && !steps[steps.length - 2].predict ? steps[steps.length - 1] : null;
  let askedCmp = false;
  let askedKeep = false;
  let askedPopFront = false;
  let askedNoPop = false;
  let popFrontSeen = false;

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
    let frontPops = 0;
    while (dq.length > 0 && dq[0] <= i - K) {
      const back = dq[dq.length - 1];
      const j = dq.shift() as number;
      frontPops++;
      snap(
        L('dq.pop_front()'),
        `dq.front() = ${j} ≤ i - k = ${i - K}: chỉ số ${j} đã rời cửa sổ [${lo}, ${i}], ` +
          `nên a[${j}] = ${A[j]} không còn được tính dù nó nhỏ. Bật khỏi đầu deque.`,
        { window: true, popped: j },
      );
      // Điểm dừng: lần đầu bật đầu (nhiễu: giữ vì đang là min, bật nhầm đầu cuối).
      const st = askable();
      if (!askedPopFront && frontPops === 1 && st) {
        askedPopFront = true;
        askNext(
          st,
          `\`i = ${i}\`, \`k = ${K}\`, đầu deque là chỉ số ${j}. Vòng \`while\` bật đầu ` +
            'kiểm `dq.front() <= i - k`. Chuyện gì xảy ra?',
          `Bật chỉ số ${j} khỏi đầu deque`,
          [
            `Giữ chỉ số ${j} vì a[${j}] = ${A[j]} đang nhỏ nhất`,
            ...(back !== j ? [`Bật chỉ số ${back} khỏi cuối deque`] : []),
          ],
          0,
          `${j} ≤ ${i} - ${K} = ${i - K} nên chỉ số ${j} nằm ngoài cửa sổ ` +
            `[${lo}, ${i}]. Dù a[${j}] nhỏ, nó không còn thuộc cửa sổ nên phải bật.`,
        );
      }
    }
    if (frontPops > 0) popFrontSeen = true;
    if (dq.length > 0 && i >= K) {
      snap(
        L('dq.front() <= i - k'),
        `dq.front() = ${dq[0]} > i - k = ${i - K}: phần tử đầu vẫn nằm trong cửa sổ, không bật đầu.`,
        { window: true },
      );
      // Điểm dừng: không bật đầu, gặp sau khi đã có lần bật đầu (nhiễu: lệch 1 ở biên).
      const st = askable();
      if (!askedNoPop && popFrontSeen && frontPops === 0 && st) {
        askedNoPop = true;
        askNext(
          st,
          `\`i = ${i}\`, \`k = ${K}\`, đầu deque là chỉ số ${dq[0]}. Vòng \`while\` bật ` +
            'đầu kiểm `dq.front() <= i - k`. Chuyện gì xảy ra?',
          `Không bật, giữ chỉ số ${dq[0]} ở đầu`,
          [`Bật chỉ số ${dq[0]} khỏi đầu deque`, 'Bật hết deque vì cửa sổ đã trượt'],
          2,
          `Cửa sổ là [${lo}, ${i}] và ${dq[0]} ≥ ${lo}, tức ${dq[0]} > i - k = ${i - K}. ` +
            'Chỉ số đầu vẫn trong cửa sổ nên giữ lại.',
        );
      }
    }

    // Bật cuối: phần tử kém hơn a[i].
    let backPops = 0;
    while (dq.length > 0 && A[dq[dq.length - 1]] >= A[i]) {
      const j = dq[dq.length - 1];
      snap(
        L('a[dq.back()] >= a[i]'),
        `So sánh cuối deque: a[${j}] = ${A[j]} ≥ a[${i}] = ${A[i]}.`,
        { window: true, cmp: j },
      );
      // Điểm dừng: lần đầu điều kiện bật cuối đúng (nhiễu: giữ vì vào trước, bật đầu).
      const st = askable();
      if (!askedCmp && st) {
        askedCmp = true;
        askNext(
          st,
          `\`a[${i}] = ${A[i]}\`, cuối deque là chỉ số ${j}. Vòng \`while\` bật cuối ` +
            'kiểm `a[dq.back()] >= a[i]`. Kết quả?',
          `Đúng (${A[j]} ≥ ${A[i]}): sắp bật ${j} khỏi cuối`,
          [
            `Sai: giữ ${j} vì nó vào trước`,
            `Chỉ số ${j} đã cũ, bật khỏi đầu deque`,
          ],
          1,
          `a[${j}] = ${A[j]} ≥ a[${i}] = ${A[i]} nên điều kiện đúng. a[${i}] nhỏ hơn ` +
            `hoặc bằng và ở lại lâu hơn, nên ${j} không bao giờ còn là min.`,
        );
      }
      dq.pop();
      backPops++;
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
      // Điểm dừng: lần đầu dừng bật cuối sau khi đã bật ít nhất một chỉ số.
      const st = askable();
      if (!askedKeep && backPops > 0 && st) {
        askedKeep = true;
        askNext(
          st,
          `Vừa bật một chỉ số khỏi cuối. \`a[${i}] = ${A[i]}\`. Vòng \`while\` bật cuối ` +
            'kiểm tiếp `a[dq.back()] >= a[i]`. Chuyện gì xảy ra?',
          `Dừng bật cuối, giữ chỉ số ${j}`,
          [`Bật tiếp chỉ số ${j}`, `Deque rỗng, đẩy ${i} vào`],
          2,
          `Cuối deque giờ là ${j} với a[${j}] = ${A[j]} < ${A[i]}: điều kiện sai nên ` +
            `vòng while dừng. ${j} vẫn có thể là min sau này.`,
        );
      }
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
  input,
  buildTrace,
};

export default monotonicQueue;
