import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
  CellState,
  StructureItem,
  TraceStep,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';
import { inputInt, inputList } from '../customInput';

const code = `struct Line { ll m, b; ll at(ll x) const { return m * x + b; } };

// l2 thừa nếu hoành độ giao điểm (l1, l3) <= hoành độ giao điểm (l1, l2)
bool bad(const Line& l1, const Line& l2, const Line& l3) {
    return (__int128)(l3.b - l1.b) * (l1.m - l2.m)
        <= (__int128)(l2.b - l1.b) * (l1.m - l3.m);
}

// S[0..n] là tổng tiền tố (tăng ngặt), dp[0] = 0
ll solve(int n, ll C, const vector<ll>& S, vector<ll>& dp) {
    deque<Line> dq;
    dq.push_back({0, 0}); // j = 0: m = -2*S[0], b = dp[0] + S[0]^2
    for (int i = 1; i <= n; i++) {
        ll x = S[i];
        // x tăng dần: đường đầu thua đường thứ hai thì bỏ hẳn
        while (dq.size() >= 2 && dq[1].at(x) <= dq[0].at(x))
            dq.pop_front();
        dp[i] = dq[0].at(x) + x * x + C;
        Line nw = {-2 * S[i], dp[i] + S[i] * S[i]}; // hệ số góc giảm dần
        while (dq.size() >= 2 && bad(dq[dq.size() - 2], dq.back(), nw))
            dq.pop_back();
        dq.push_back(nw);
    }
    return dp[n];
}`;

const SAMPLE_A = [1, 3, 1, 1, 2, 3];
const SAMPLE_C = 9;

/** Ô nhập "Dữ liệu của em": dãy a đem chia đoạn và chi phí cố định C của mỗi đoạn. */
const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Dãy a',
      kind: 'int-list',
      default: SAMPLE_A,
      min: 1,
      max: 9,
      rangeWhy:
        'vì a[i] phải dương để tổng tiền tố S tăng ngặt (code dựa vào điều đó), và nhỏ để số trong bảng không quá dài',
      minLength: 2,
      maxLength: 7,
      lengthWhy: 'vì mỗi phần tử thêm một cột và một đường thẳng, nhiều hơn thì không vừa màn hình',
      hint: '2 đến 7 số từ 1 đến 9, cách nhau bằng dấu cách hoặc dấu phẩy.',
    },
    {
      id: 'c',
      label: 'Chi phí C của mỗi đoạn',
      kind: 'int',
      default: SAMPLE_C,
      min: 0,
      max: 99,
      rangeWhy: 'vì chi phí không âm, và nhỏ để số trong bảng không quá dài',
      hint: 'Một số nguyên từ 0 đến 99. C càng lớn thì càng nên gộp thành ít đoạn.',
    },
  ],
};

interface Line {
  m: number;
  b: number;
  /** Chỉ số j sinh ra đường (đường L_j). */
  j: number;
}

/** Đánh dấu riêng cho một bước. */
interface Marks {
  /** Hiện hàng giá trị các đường tại x hiện tại. */
  showY?: boolean;
  /** Các cột đang so sánh. */
  cmp?: number[];
  /** Cột vừa bị loại khỏi deque ở bước này. */
  popped?: number;
  /** Cột đường mới (chưa vào deque hoặc vừa vào). */
  fresh?: number;
  /** Cột dp vừa ghi. */
  wrote?: number;
  /** Cột đường cho đáp án dp[i]. */
  best?: number;
}

const at = (l: Line, x: number): number => l.m * x + l.b;

/** Số nguyên viết dấu trừ Unicode cho phần mô tả. */
const num = (v: number): string => (v < 0 ? `−${-v}` : String(v));

/** Phân số p/q dạng gọn để mô tả, ví dụ "7/3 ≈ 2.33" hoặc "4". */
function frac(p: number, q: number): string {
  if (q < 0) {
    p = -p;
    q = -q;
  }
  if (p % q === 0) return num(p / q);
  const v = Math.round((p / q) * 100) / 100;
  return `${num(p)}/${q} ≈ ${num(v)}`;
}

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
  const C = inputInt(data, 'c', SAMPLE_C);
  // Đánh dấu sự kiện đã hỏi để chọn điểm dừng "đoán bước kế".
  let askedFront = false;
  let askedBack = false;
  let askedDp = false;
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    if (lines.findIndex((l, t) => t > k && l.includes(needle)) >= 0) {
      throw new Error(`trùng: ${needle}`);
    }
    return k + 1;
  };

  const n = A.length;
  const S: number[] = [0];
  for (const v of A) S.push(S[S.length - 1] + v);
  const dp: (number | null)[] = new Array<number | null>(n + 1).fill(null);
  dp[0] = 0;
  /** Đường L_j (null nếu chưa tạo). */
  const made: (Line | null)[] = new Array<Line | null>(n + 1).fill(null);
  const removed: boolean[] = new Array<boolean>(n + 1).fill(false);
  let dq: Line[] = [];
  const steps: TraceStep[] = [];
  let i = 0;
  let x: number | null = null;

  const snap = (line: number | number[], description: string, m: Marks): void => {
    const cols = n + 1;
    const inDq = new Set(dq.map((l) => l.j));
    const sCells: BoardCell[] = S.map((v, j) => ({
      value: String(v),
      state: j === i && x !== null ? 'active' : 'default',
    }));
    const mCells: BoardCell[] = [];
    const bCells: BoardCell[] = [];
    const dqCells: BoardCell[] = [];
    const yCells: BoardCell[] = [];
    for (let j = 0; j < cols; j++) {
      const l = made[j];
      let st: CellState = 'default';
      if (l === null) st = 'default';
      else if (j === m.popped) st = 'swap';
      else if (removed[j]) st = 'muted';
      else if (m.cmp?.includes(j)) st = 'compare';
      else if (j === m.fresh) st = 'active';
      else if (j === m.best) st = 'selected';
      mCells.push({ value: l === null ? '' : String(l.m), state: st });
      bCells.push({ value: l === null ? '' : String(l.b), state: st });
      let dv = '';
      if (inDq.has(j)) dv = 'giữ';
      else if (removed[j] || j === m.popped) dv = 'bỏ';
      else if (j === m.fresh) dv = 'mới';
      dqCells.push({ value: dv, state: dv === '' ? 'default' : st });
      const showY = m.showY === true && x !== null && l !== null && inDq.has(j);
      yCells.push({
        value: showY && l !== null && x !== null ? String(at(l, x)) : '',
        state: showY ? st : 'default',
      });
    }
    const dpCells: BoardCell[] = dp.map((v, j) => ({
      value: v === null ? '' : String(v),
      state: j === m.wrote ? 'swap' : v === null ? 'default' : 'sorted',
    }));
    const ptr: BoardPointer[] = [];
    if (dq.length > 0) {
      ptr.push({ index: dq[0].j, label: 'đầu' });
      if (dq.length > 1) ptr.push({ index: dq[dq.length - 1].j, label: 'cuối' });
    }
    const items: StructureItem[] = dq.map((l) => ({
      label: `L${l.j}`,
      value: `m=${l.m}, b=${l.b}`,
      state: l.j === m.fresh ? 'new' : m.cmp?.includes(l.j) ? 'active' : 'default',
    }));
    if (m.popped !== undefined) {
      const l = made[m.popped];
      if (l !== null) {
        const item: StructureItem = {
          label: `L${l.j}`,
          value: `m=${l.m}, b=${l.b}`,
          state: 'removed',
        };
        if (dq.length > 0 && l.j < dq[0].j) items.unshift(item);
        else items.push(item);
      }
    }
    const variables: Record<string, string> = { C: String(C) };
    if (x !== null) {
      variables.i = String(i);
      variables.x = String(x);
    }
    variables['dq.size()'] = String(dq.length);
    const rows = [
      { label: 'S', cells: sCells },
      { label: 'm', cells: mCells },
      { label: 'b', cells: bCells },
      { label: 'deque', cells: dqCells, pointers: ptr },
    ];
    rows.push({ label: x === null ? 'y tại x' : `y tại ${x}`, cells: yCells });
    rows.push({ label: 'dp', cells: dpCells });
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [{ kind: 'queue', title: 'deque<Line> dq (đầu trước)', items }],
      variables,
      board: {
        rows,
        colLabels: S.map((_, j) => String(j)),
        caption:
          'Cột j là đường L_j: m = −2·S[j], b = dp[j] + S[j]². Hàng "y tại x" là giá trị m·x + b của các đường còn trong deque',
      },
    });
  };

  // Khởi tạo.
  made[0] = { m: 0, b: 0, j: 0 };
  dq = [made[0]];
  snap(
    L('dq.push_back({0, 0})'),
    `a = [${A.join(', ')}], C = ${C}, tổng tiền tố S = [${S.join(', ')}]. ` +
      'Mỗi j cho một đường y = m·x + b với m = −2·S[j], b = dp[j] + S[j]². ' +
      'Deque bắt đầu với L0: m = 0, b = 0.',
    {},
  );

  for (i = 1; i <= n; i++) {
    x = S[i];
    snap(
      [L('for (int i = 1'), L('ll x = S[i]')],
      `i = ${i}: truy vấn tại x = S[${i}] = ${x}. dp[${i}] = min(m·${x} + b) + ${x}² + ${C}, ` +
        'lấy min trên các đường đang trong deque.',
      { showY: true },
    );

    // Bỏ đầu deque.
    while (dq.length >= 2 && at(dq[1], x) <= at(dq[0], x)) {
      const l0 = dq[0];
      const l1 = dq[1];
      snap(
        L('dq[1].at(x) <= dq[0].at(x)'),
        `So hai đường đầu tại x = ${x}: L${l1.j} cho ${num(at(l1, x))} ≤ L${l0.j} cho ${num(at(l0, x))}.`,
        { showY: true, cmp: [l0.j, l1.j] },
      );
      if (!askedFront) {
        askedFront = attachPredict(
          steps,
          `Vòng \`while\` bỏ đầu so \`dq[1].at(${x})\` với \`dq[0].at(${x})\`. Kết quả và hành động kế tiếp?`,
          `L${l1.j} ≤ L${l0.j}: bỏ L${l0.j} khỏi đầu`,
          [
            `L${l1.j} > L${l0.j}: dừng, giữ L${l0.j}`,
            `Bỏ L${l1.j} vì nó mới hơn`,
          ],
          0,
          `Tại x = ${x}: L${l1.j} = ${num(at(l1, x))}, L${l0.j} = ${num(at(l0, x))}; ` +
            'x chỉ tăng nên đường đầu đã thua thì bỏ hẳn.',
        );
      }
      dq.shift();
      removed[l0.j] = true;
      snap(
        L('dq.pop_front()'),
        `Bỏ L${l0.j}. L${l1.j} có m = ${num(l1.m)} < ${num(l0.m)} nên khi x tăng nó giảm nhanh hơn, ` +
          // Hai đường bằng nhau đúng tại x thì chỉ nói "không cao hơn".
          `${at(l1, x) === at(l0, x) ? 'không cao hơn' : 'luôn thấp hơn'} L${l0.j} với mọi x ≥ ${x}. ` +
          `Các truy vấn sau có x lớn hơn nên không cần L${l0.j}.`,
        { showY: true, popped: l0.j },
      );
    }
    if (dq.length >= 2) {
      const l0 = dq[0];
      const l1 = dq[1];
      snap(
        L('dq[1].at(x) <= dq[0].at(x)'),
        `L${l1.j} cho ${num(at(l1, x))} > L${l0.j} cho ${num(at(l0, x))} tại x = ${x}: ` +
          `đường đầu L${l0.j} đang thấp nhất, dừng bỏ đầu.`,
        { showY: true, cmp: [l0.j, l1.j] },
      );
    }

    const best = dq[0];
    const v = at(best, x);
    dp[i] = v + x * x + C;
    snap(
      L('dp[i] = dq[0].at(x)'),
      `dp[${i}] = L${best.j}(${x}) + ${x}² + ${C} = ${num(v)} + ${x * x} + ${C} = ${dp[i]}. ` +
        `Nghĩa là đoạn cuối là a[${best.j + 1}..${i}].`,
      { showY: true, best: best.j, wrote: i },
    );
    if (!askedDp && best.j !== 0) {
      const second = dq.length >= 2 ? at(dq[1], x) + x * x + C : v + C;
      askedDp = attachPredict(
        steps,
        `Deque đã ổn định. Sau bước này \`dp[${i}]\` bằng mấy?`,
        String(dp[i]),
        [String(v + x * x), String(second), String(v + x + C)],
        2,
        `Đường đầu L${best.j} cho ${num(v)} tại x = ${x}, cộng $x^2 + C$ = ${x * x} + ${C} ` +
          `được ${dp[i]}.`,
      );
    }

    const dpi = dp[i] as number;
    const nw: Line = { m: -2 * S[i], b: dpi + S[i] * S[i], j: i };
    made[i] = nw;
    snap(
      L('Line nw = '),
      `Đường mới L${i}: m = −2·${S[i]} = ${num(nw.m)}, b = ${dpi} + ${S[i]}² = ${nw.b}. ` +
        `Hệ số góc ${num(nw.m)} nhỏ hơn mọi đường trước nên L${i} sẽ nằm cuối deque.`,
      { fresh: i },
    );
    if (i === n) {
      attachPredict(
        steps,
        `Tạo đường mới L${i} từ \`dp[${i}]\` vừa tính. Hệ số b của L${i} bằng mấy?`,
        String(nw.b),
        [String(dpi), String(dpi - S[i] * S[i]), String(dpi + 2 * S[i])],
        1,
        `b = dp[${i}] + S[${i}]² = ${dpi} + ${S[i] * S[i]} = ${nw.b}.`,
      );
    }

    // Bỏ cuối deque.
    for (;;) {
      if (dq.length < 2) {
        break;
      }
      const l1 = dq[dq.length - 2];
      const l2 = dq[dq.length - 1];
      const p13 = nw.b - l1.b;
      const q13 = l1.m - nw.m;
      const p12 = l2.b - l1.b;
      const q12 = l1.m - l2.m;
      const isBad = p13 * q12 <= p12 * q13;
      const cmpText =
        `Giao của L${l1.j} và L${i} tại x = ${frac(p13, q13)}, ` +
        `giao của L${l1.j} và L${l2.j} tại x = ${frac(p12, q12)}.`;
      if (!isBad) {
        snap(
          L('bad(dq[dq.size() - 2]'),
          `${cmpText} ${frac(p13, q13).split(" ").pop()} > ${frac(p12, q12).split(" ").pop()}: giao với L${i} đến sau nên trước đó có đoạn L${l2.j} thấp nhất. ` +
            `bad = false, giữ L${l2.j}.`,
          { cmp: [l1.j, l2.j], fresh: i },
        );
        if (!askedBack) {
          askedBack = attachPredict(
            steps,
            // Cho sẵn hai hoành độ giao điểm: chỉ hỏi cách đọc `bad`, không bắt nhẩm phân số.
            `\`bad(L${l1.j}, L${l2.j}, L${i})\`: giao L${l1.j}–L${i} tại x ≈ ` +
              `${frac(p13, q13).split(' ').pop()}, giao L${l1.j}–L${l2.j} tại x ≈ ` +
              `${frac(p12, q12).split(' ').pop()}. Kết quả?`,
            `\`bad\` trả về false, nên giữ L${l2.j} và dừng vòng bỏ cuối`,
            [
              `\`bad\` trả về true, nên bỏ L${l2.j} khỏi cuối deque`,
              `\`bad\` trả về true, nên bỏ L${l1.j} khỏi deque`,
            ],
            2,
            `bad chỉ đúng khi giao (L${l1.j}, L${i}) ≤ giao (L${l1.j}, L${l2.j}). Ở đây giao với ` +
              `L${i} đến sau, nên giữa hai giao điểm vẫn có đoạn x mà L${l2.j} thấp nhất.`,
          );
        }
        break;
      }
      snap(
        L('bad(dq[dq.size() - 2]'),
        `${cmpText} ${frac(p13, q13).split(" ").pop()} ≤ ${frac(p12, q12).split(" ").pop()}: L${i} xuống dưới L${l1.j} không muộn hơn L${l2.j}, ` +
          `và sau đó L${i} dốc hơn nên luôn thấp hơn L${l2.j}. bad = true.`,
        { cmp: [l1.j, l2.j], fresh: i },
      );
      dq.pop();
      removed[l2.j] = true;
      snap(
        L('dq.pop_back()'),
        `Bỏ L${l2.j} khỏi cuối: không có x nào mà L${l2.j} thấp nhất, nó không còn trên bao dưới.`,
        { popped: l2.j, fresh: i },
      );
    }

    dq.push(nw);
    snap(
      L('dq.push_back(nw)'),
      `Đẩy L${i} vào cuối. Deque giữ ${dq.map((l) => `L${l.j}`).join(', ')}, ` +
        'hệ số góc giảm dần từ đầu tới cuối.',
      { fresh: i },
    );
  }

  // Đối chiếu với quy hoạch động O(n²).
  const ref: number[] = [0];
  for (let t = 1; t <= n; t++) {
    let best = Infinity;
    for (let j = 0; j < t; j++) {
      best = Math.min(best, ref[j] + (S[t] - S[j]) ** 2);
    }
    ref.push(best + C);
  }
  if (ref.join(',') !== dp.join(',')) throw new Error('sai kết quả');

  x = null;
  i = 0;
  snap(
    L('return dp[n]'),
    `Xong: dp = [${dp.join(', ')}], đáp án dp[${n}] = ${dp[n]}. ` +
      `Mỗi đường vào và ra deque nhiều nhất một lần nên tổng thời gian O(n), thay vì O(n²) khi duyệt mọi j.`,
    {},
  );
  return steps;
}

const convexHullTrick: AlgorithmVisualization = {
  id: 'convex-hull-trick',
  title: 'Convex Hull Trick bằng deque',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  buildTrace,
};

export default convexHullTrick;
