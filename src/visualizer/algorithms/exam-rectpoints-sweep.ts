/**
 * Kho đề, bài "Phủ điểm bằng mảnh giấy" (subtask 5): quét cạnh phải, cộng
 * trên đoạn và lấy lớn nhất trên trục tung.
 *
 * Bước nhảy so với subtask 4: góc trên phải không còn phải trùng một điểm. Thay vì
 * đếm tại một vị trí cạnh trên, mỗi điểm trong dải cộng 1 cho cả đoạn [y, y + h]
 * các vị trí cạnh trên Y; đáp án là giá trị lớn nhất trên trục (gốc cây phân đoạn).
 */
import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  StructureView,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `sort(p.begin(), p.end());             // quét theo hoành độ tăng dần
// ys: các tung độ khác nhau, tăng dần (nén tọa độ)
// update(...): cây phân đoạn cộng v trên một đoạn; mx[1] là lớn nhất cả trục

// điểm có tung độ y cộng v cho mọi vị trí cạnh trên Y trong [y, y + h]
auto apply = [&](int y, int v) {
    int a = lower_bound(ys.begin(), ys.end(), y) - ys.begin();
    int b = upper_bound(ys.begin(), ys.end(), y + h) - ys.begin() - 1;
    update(1, 0, m - 1, a, b, v);
};

int best = 0, lo = 0;
for (int i = 0; i < n; i++) {            // cạnh phải đi qua hoành độ p[i].first
    apply(p[i].second, 1);
    while (p[lo].first < p[i].first - w) {   // điểm lo đã ra khỏi cạnh trái
        apply(p[lo].second, -1);
        lo++;
    }
    best = max(best, mx[1]);
}
cout << best << '\\n';`;

/** Mảnh giấy 2 × 2 và sáu điểm: hai nhóm ba điểm nằm chéo nhau. */
const SAMPLE_W = 2;
const SAMPLE_H = 2;
const SAMPLE_POINTS: readonly (readonly [number, number])[] = [
  [4, 5],
  [1, 3],
  [6, 4],
  [2, 2],
  [5, 6],
  [3, 1],
];

type Pt = readonly [number, number];

/**
 * Sinh trace cho mảnh giấy `W` × `H` và các điểm `POINTS`. Tách tham số để test
 * đối chiếu đáp án với cách thử mọi góc; trang chỉ dùng dữ liệu mẫu. Hàng "phủ"
 * là giá trị mà cây phân đoạn quản lý; mô phỏng tính thẳng từng ô cho dễ nhìn.
 */
export function traceFor(W: number, H: number, POINTS: readonly Pt[]): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string): number => {
    const k = lines.findIndex((l) => l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const LN = {
    sort: [L('sort(p.begin()'), L('// ys:')],
    init: L('int best = 0, lo = 0;'),
    add: [L('apply(p[i].second, 1);'), L('int a = lower_bound'), L('int b = upper_bound')],
    remove: [L('while (p[lo].first'), L('apply(p[lo].second, -1);'), L('lo++;')],
    best: L('best = max(best, mx[1]);'),
    out: L("cout << best << '\\n';"),
  };

  const p = [...POINTS].sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const ys = [...new Set(p.map((q) => q[1]))].sort((u, v) => u - v);
  const m = ys.length;
  const cov = new Array<number>(m).fill(0);
  const here = new Array<number>(m).fill(0);
  const where = new Array<'chưa' | 'trong dải' | 'đã ra'>(p.length).fill('chưa');
  let best = 0;
  let lo = 0;
  let bestAt: [number, number] | null = null;

  const steps: TraceStep[] = [];
  const mxOf = (): number => Math.max(...cov);
  const board = (range: [number, number] | null, rangeState: CellState, peak: boolean): BoardView => {
    const mx = mxOf();
    const mark = (k: number): CellState => {
      if (range && k >= range[0] && k <= range[1]) return rangeState;
      if (peak && mx > 0 && cov[k] === mx) return 'selected';
      return 'default';
    };
    return {
      rows: [
        { label: 'điểm', cells: here.map((c) => ({ value: String(c), state: c > 0 ? 'window' : 'default' })) },
        { label: 'phủ', cells: cov.map((c, k) => ({ value: String(c), state: mark(k) })) },
      ],
      colLabels: ys.map(String),
      caption: 'Cột là vị trí Y của cạnh trên mảnh giấy',
    };
  };
  const list = (hot: number | null, state: 'new' | 'removed' | 'active'): StructureView => ({
    kind: 'list',
    title: 'p (đã sắp)',
    items: p.map((q, k) => ({
      label: `(${q[0]}, ${q[1]})`,
      value: where[k],
      state: k === hot ? state : where[k] === 'trong dải' ? 'active' : 'default',
    })),
  });
  const push = (
    line: number | number[],
    description: string,
    b: BoardView,
    st: StructureView,
    X: number | null,
  ): void => {
    const variables: Record<string, string> = {};
    if (X !== null) {
      variables.X = String(X);
      variables['X - w'] = String(X - W);
    }
    variables.w = String(W);
    variables.h = String(H);
    variables.lo = String(lo);
    variables['mx[1]'] = String(mxOf());
    variables.best = String(best);
    steps.push({ line, description, nodes: {}, edges: {}, structures: [st], variables, board: b });
  };
  const ask = (prompt: string, choices: string[], answer: number, explain: string): void => {
    steps[steps.length - 1].predict = { prompt, choices, answer, explain };
  };
  /** Đoạn chỉ số [a, b] trên trục nén ứng với [y, y + h]. */
  const span = (y: number): [number, number] => {
    const a = ys.findIndex((v) => v >= y);
    let b = -1;
    for (let k = 0; k < m; k++) if (ys[k] <= y + H) b = k;
    return [a, b];
  };
  const apply = (y: number, v: number): [number, number] => {
    const [a, b] = span(y);
    for (let k = a; k <= b; k++) cov[k] += v;
    here[ys.indexOf(y)] += v;
    return [a, b];
  };

  push(
    [...LN.sort, LN.init],
    `Sắp ${p.length} điểm theo x, nén tung độ còn ${m} cột. Hàng điểm: số điểm của dải ` +
      'có tung độ Y; hàng phủ: số điểm phủ được nếu cạnh trên đặt ở Y.',
    board(null, 'default', false),
    list(null, 'active'),
    null,
  );

  for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i];
    const X = x;
    where[i] = 'trong dải';
    const [a, b] = apply(y, 1);
    const yTop = ys[b];
    push(
      LN.add,
      `Cạnh phải X = ${X}. Điểm (${x}, ${y}) được phủ khi ${y} ≤ Y ≤ ${y + H}, nên cộng 1 ` +
        `cho ${a === b ? `cột Y = ${yTop}` : `các cột Y = ${ys[a]}..${yTop}`}` +
        (y + H > yTop ? ` (trục chỉ tới ${yTop}).` : '.'),
      board([a, b], 'swap', false),
      list(i, 'new'),
      X,
    );
    if (i === 1) {
      ask(
        `Điểm (${x}, ${y}) vào dải với h = ${H}. Hàng phủ được cộng 1 ở những cột Y nào?`,
        [`Y = ${y}..${y + H}`, `Y = ${y - H}..${y}`, `Chỉ Y = ${y}`],
        0,
        `Cạnh trên Y phủ được điểm khi Y - h ≤ ${y} ≤ Y, tức ${y} ≤ Y ≤ ${y + H}. Đoạn nằm ` +
          'phía trên tung độ của điểm, không phải phía dưới.',
      );
    } else if (i === 2) {
      const k = ys.indexOf(y + H <= ys[m - 1] ? ys[b] : ys[a]);
      const col = ys[k];
      ask(
        `Thêm điểm (${x}, ${y}). Ô phủ ở cột Y = ${col} thành bao nhiêu?`,
        [String(cov[k] - 1), String(cov[k]), String(cov[k] + 1)],
        1,
        `Cột Y = ${col} nằm trong đoạn ${ys[a]}..${yTop} của điểm mới nên tăng từ ` +
          `${cov[k] - 1} lên ${cov[k]}: cạnh trên ở đó phủ ${cov[k]} điểm của dải.`,
      );
    } else if (i === 3 && y + H > yTop) {
      ask(
        `Điểm (${x}, ${y}) cần đoạn Y = ${y}..${y + H}, nhưng ys chỉ có tới ${ys[m - 1]}. ` +
          'b = upper_bound(...) - 1 trỏ tới tung độ nào?',
        [String(y + H), String(yTop), String(y)],
        1,
        `upper_bound tìm phần tử đầu tiên lớn hơn ${y + H}; không có nên trả về ys.end(). ` +
          `Lùi 1 là tung độ lớn nhất ${yTop}, cột cuối của trục nén.`,
      );
    }

    while (p[lo][0] < X - W) {
      const [ox, oy] = p[lo];
      where[lo] = 'đã ra';
      const [ra, rb] = apply(oy, -1);
      const removed = lo;
      lo++;
      push(
        LN.remove,
        `(${ox}, ${oy}) có x = ${ox} < X - w = ${X - W}: đã ra khỏi cạnh trái. Trừ 1 ở các ` +
          `cột Y = ${ys[ra]}..${ys[rb]}, lo = ${lo}.`,
        board([ra, rb], 'muted', false),
        list(removed, 'removed'),
        X,
      );
      if (i === 4 && removed === lo - 1) {
        const next = p[lo];
        ask(
          `Cạnh phải X = ${X}, w = ${W}. Điểm nào rời dải ở bước này?`,
          [`(${ox}, ${oy}) và (${next[0]}, ${next[1]})`, `(${ox}, ${oy})`, 'Không điểm nào'],
          1,
          `Chỉ (${ox}, ${oy}) có x < ${X - W}. Điểm (${next[0]}, ${next[1]}) có x = ` +
            `${next[0]}, đúng bằng X - w, nên nằm trên cạnh trái và vẫn được phủ.`,
        );
      }
    }

    const mx = mxOf();
    const prev = best;
    if (mx > best) {
      best = mx;
      bestAt = [X, ys[cov.indexOf(mx)]];
    }
    push(
      LN.best,
      `mx[1] = ${mx}: cạnh trên đặt ở ${cov
        .map((c, k) => (c === mx ? ys[k] : null))
        .filter((v) => v !== null)
        .map((v) => `Y = ${v}`)
        .join(' hoặc ')} phủ ${mx} điểm. ` +
        (mx > prev ? `best tăng lên ${best}.` : `best giữ ${best}.`),
      board(null, 'default', true),
      list(null, 'active'),
      X,
    );
  }

  // Cách của subtask 4: chỉ thử góc trên phải trùng một điểm.
  const atPoint = Math.max(
    0,
    ...p.map(([X, Y]) => p.filter(([x, y]) => X - W <= x && x <= X && Y - H <= y && y <= Y).length),
  );
  const cornerNote =
    bestAt && atPoint < best
      ? ` Góc trên phải (${bestAt[0]}, ${bestAt[1]}) không trùng điểm nào; chỉ thử góc tại ` +
        `một điểm thì được ${atPoint}.`
      : ' Mỗi điểm vào cây một lần, ra nhiều nhất một lần.';
  push(
    LN.out,
    `In best = ${best}.${cornerNote}`,
    board(null, 'default', true),
    list(null, 'active'),
    null,
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'exam-rectpoints-sweep',
  title: 'Phủ điểm: quét cạnh phải, cộng trên đoạn trục tung',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace: () => traceFor(SAMPLE_W, SAMPLE_H, SAMPLE_POINTS),
};

export default viz;
