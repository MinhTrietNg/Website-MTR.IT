/**
 * Kho đề, bài "Bản đồ cổ" (subtask 2): gộp vị trí bằng DSU, chỉ lật phần ngắn.
 *
 * Bước nhảy so với subtask trâu: không cập nhật vị trí của cả N + 1 nếp sau mỗi
 * lần gấp, mà coi mỗi vị trí trên bàn là một nút; vị trí bị lật trỏ sang chỗ mới
 * và rời dải, nên mỗi vị trí chỉ bị duyệt một lần.
 */
import type {
  AlgorithmVisualization,
  BoardCell,
  BoardPointer,
  BoardView,
  CellState,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `int find(int v) {                 // đi theo par tới vị trí còn trên dải
    int r = v;
    while (par[r] != r) r = par[r];
    while (par[v] != r) { int nx = par[v]; par[v] = r; v = nx; }
    return r;
}

iota(par.begin(), par.end(), 0);  // par[p] = p: vị trí p còn trên dải
cnt.assign(n + 1, 1);             // số nếp gấp đang nằm ở vị trí p
int lo = 0, hi = n;
while (k--) {
    int x;
    cin >> x;
    int q = find(x);              // vị trí hiện tại của nếp gấp số x
    if (q - lo <= hi - q) {       // trái không dài hơn: lật trái sang phải
        for (int p = lo; p < q; p++) {
            par[p] = 2 * q - p;
            cnt[2 * q - p] += cnt[p];
        }
        lo = q;
    } else {                      // phải ngắn hơn: lật phải sang trái
        for (int p = q + 1; p <= hi; p++) {
            par[p] = 2 * q - p;
            cnt[2 * q - p] += cnt[p];
        }
        hi = q;
    }
}
cout << hi - lo + 1 << '\\n';
for (int p = lo; p <= hi; p++) cout << cnt[p] << (p < hi ? ' ' : '\\n');`;

/** Bản đồ dài 8 đơn vị, gấp bốn lần tại các nếp có số hiệu ban đầu dưới đây. */
const SAMPLE_N = 8;
const SAMPLE_FOLDS = [3, 1, 3, 2];

/** Đáp án theo cách trâu của subtask 1: lưu vị trí của từng nếp gấp. */
function bruteCounts(N: number, FOLDS: readonly number[]): number[] {
  const pos = Array.from({ length: N + 1 }, (_, c) => c);
  let lo = 0;
  let hi = N;
  for (const x of FOLDS) {
    const q = pos[x];
    if (q - lo <= hi - q) {
      for (let c = 0; c <= N; c++) if (pos[c] < q) pos[c] = 2 * q - pos[c];
      lo = q;
    } else {
      for (let c = 0; c <= N; c++) if (pos[c] > q) pos[c] = 2 * q - pos[c];
      hi = q;
    }
  }
  const out: number[] = [];
  for (let p = lo; p <= hi; p++) out.push(pos.filter((v) => v === p).length);
  return out;
}

/**
 * Sinh trace cho bản đồ dài `N`, gấp lần lượt tại các nếp `FOLDS`. Tách tham số
 * để test đối chiếu `cnt` với cách trâu trên nhiều dãy gấp; trang chỉ dùng dữ liệu mẫu.
 */
export function traceFor(N: number, FOLDS: readonly number[]): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string, from = 0): number => {
    const k = lines.findIndex((l, idx) => idx >= from && l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const elseLine = L('} else {');
  const LN = {
    findLoop: L('while (par[r] != r)'),
    compress: L('while (par[v] != r)'),
    init: [L('iota('), L('cnt.assign'), L('int lo = 0')],
    q: L('int q = find(x)'),
    ifLeft: L('if (q - lo <= hi - q)'),
    left: [L('par[p] = 2 * q - p'), L('cnt[2 * q - p] += cnt[p]')],
    lo: L('lo = q;'),
    elseRight: elseLine,
    right: [L('par[p] = 2 * q - p', elseLine), L('cnt[2 * q - p] += cnt[p]', elseLine)],
    hi: L('hi = q;'),
    out: [L('cout << hi - lo + 1'), L('for (int p = lo; p <= hi; p++) cout')],
  };

  const par = Array.from({ length: N + 1 }, (_, p) => p);
  const cnt = new Array<number>(N + 1).fill(1);
  let lo = 0;
  let hi = N;
  let flipped = 0;

  const steps: TraceStep[] = [];
  const board = (
    marks: Record<number, CellState>,
    parMarks: Record<number, CellState>,
    extra: BoardPointer[],
  ): BoardView => {
    const cell = (v: number, p: number, m: Record<number, CellState>): BoardCell => ({
      value: String(v),
      state: m[p] ?? (p < lo || p > hi ? 'muted' : 'default'),
    });
    return {
      rows: [
        { label: 'par', cells: par.map((v, p) => cell(v, p, parMarks)), pointers: extra },
        {
          label: 'cnt',
          cells: cnt.map((v, p) => cell(v, p, marks)),
          pointers: [
            { index: lo, label: 'lo' },
            { index: hi, label: 'hi' },
          ],
        },
      ],
      colLabels: par.map((_, p) => String(p)),
      caption: 'Cột là vị trí trên bàn; ô gạch chéo đã rời dải',
    };
  };
  const push = (
    line: number | number[],
    description: string,
    b: BoardView,
    variables: Record<string, string>,
  ): void => {
    steps.push({ line, description, nodes: {}, edges: {}, structures: [], variables, board: b });
  };
  const ask = (prompt: string, choices: string[], answer: number, explain: string): void => {
    steps[steps.length - 1].predict = { prompt, choices, answer, explain };
  };
  const vars = (more: Record<string, string>): Record<string, string> => ({
    ...more,
    lo: String(lo),
    hi: String(hi),
    'đã lật': String(flipped),
  });

  push(
    LN.init,
    `Nút p là vị trí p trên bàn. Lúc đầu par[p] = p (còn trên dải) và cnt[p] = 1 (một ` +
      `nếp gấp). Dải từ lo = 0 tới hi = ${N}.`,
    board({}, {}, []),
    vars({}),
  );

  FOLDS.forEach((x, t) => {
    const no = t + 1;
    // find(x): lần theo par tới gốc rồi nén đường đi.
    const path = [x];
    while (par[path[path.length - 1]] !== path[path.length - 1]) {
      path.push(par[path[path.length - 1]]);
    }
    const q = path[path.length - 1];
    const hops = path.length - 1;
    const pathMarks: Record<number, CellState> = {};
    for (const v of path) pathMarks[v] = 'compare';
    pathMarks[q] = 'active';
    let how: string;
    if (hops === 0) {
      how = `par[${x}] = ${x} nên nếp ${x} chưa bị lật lần nào, q = find(${x}) = ${q}.`;
    } else if (hops === 1) {
      how =
        `par[${x}] = ${q} mà par[${q}] = ${q}, tức nếp ${x} đã bị lật sang vị trí ${q} ` +
        `và vị trí này còn trên dải. Vậy q = find(${x}) = ${q}.`;
    } else {
      how =
        `đi theo par ${path.join(' → ')}, các vị trí nếp ${x} từng nằm. ` +
        `Gốc ${q} nên q = ${q}; nén đường đi đặt par[${x}] = ${q}.`;
    }
    for (const v of path) if (v !== q) par[v] = q;
    push(
      hops >= 2 ? [LN.q, LN.findLoop, LN.compress] : [LN.q, LN.findLoop],
      `Lần gấp ${no} tại nếp ${x}: ${how}`,
      board({ [q]: 'active' }, pathMarks, [{ index: q, label: 'q' }]),
      vars({ x: String(x), q: String(q) }),
    );
    if (no === 2) {
      ask(
        `Nếp ${x} đã bị lật ở lần gấp 1 (quanh vị trí ${FOLDS[0]}). Bây giờ nếp ${x} ` +
          'đang nằm ở vị trí nào?',
        [String(x), String(q - 1), String(q), String(q + 1)],
        2,
        `Lật quanh q = ${FOLDS[0]} đưa vị trí ${x} sang 2 × ${FOLDS[0]} - ${x} = ${q}, ghi ` +
          `lại bằng par[${x}] = ${q}. Vị trí ${q} còn trên dải nên find(${x}) = ${q}.`,
      );
    } else if (no === 4) {
      ask(
        `Lần gấp 4 tại nếp ${x}. Đi theo \`par\` từ nút ${x} thì dừng ở vị trí nào?`,
        [String(path[1]), String(x), String(q + 1), String(q)],
        3,
        `par[${x}] = ${path[1]} (lật lần 1), par[${path[1]}] = ${q} (lật lần 2), còn ` +
          `par[${q}] = ${q} là gốc. Nếp ${x} đang nằm ở vị trí ${q}.`,
      );
    }

    const leftLen = q - lo;
    const rightLen = hi - q;
    const flipLeft = leftLen <= rightLen;
    const from = flipLeft ? lo : q + 1;
    const to = flipLeft ? q - 1 : hi;
    const part: number[] = [];
    for (let p = from; p <= to; p++) part.push(p);
    const win: Record<number, CellState> = { [q]: 'active' };
    for (const p of part) win[p] = 'window';
    const range = part.length === 1 ? `vị trí ${from}` : `${part.length} vị trí ${from}..${to}`;
    push(
      flipLeft ? LN.ifLeft : [LN.ifLeft, LN.elseRight],
      `Trái dài q - lo = ${leftLen}, phải dài hi - q = ${rightLen}. ` +
        (flipLeft
          ? `${leftLen === rightLen ? 'Bằng nhau thì theo đề lật trái' : 'Trái ngắn hơn nên lật trái'}` +
            `: chỉ duyệt ${range}, không phải cả dải.`
          : `Phải ngắn hơn nên lật phải: chỉ duyệt ${range}, không phải cả dải.`),
      board(win, win, [{ index: q, label: 'q' }]),
      vars({ x: String(x), q: String(q) }),
    );
    if (no === 3) {
      ask(
        `q = ${q}, dải đang chạy từ lo = ${lo} tới hi = ${hi}. Lần gấp này duyệt những ` +
          'vị trí nào?',
        [`Vị trí ${lo} và ${lo + 1}`, `Chỉ vị trí ${hi}`, `Cả dải ${lo}..${hi}`],
        1,
        `Trái dài ${q} - ${lo} = ${leftLen}, phải dài ${hi} - ${q} = ${rightLen}. Phần ` +
          `phải ngắn hơn nên chỉ lật vị trí ${hi} sang 2 × ${q} - ${hi} = ${2 * q - hi}.`,
      );
    }

    for (const p of part) {
      const dst = 2 * q - p;
      const before = cnt[dst];
      par[p] = dst;
      cnt[dst] += cnt[p];
      flipped++;
      push(
        flipLeft ? LN.left : LN.right,
        `p = ${p} lật sang 2 × ${q} - ${p} = ${dst}: par[${p}] = ${dst}, ` +
          `cnt[${dst}] = ${before} + ${cnt[p]} = ${cnt[dst]}. ` +
          `Vị trí ${p} rời dải và không bao giờ bị duyệt lại.`,
        board({ [p]: 'compare', [dst]: 'swap' }, { [p]: 'swap' }, [
          { index: p, label: 'p' },
          { index: q, label: 'q' },
        ]),
        vars({ x: String(x), q: String(q), p: String(p) }),
      );
      if (no === 2 && p === to) {
        ask(
          `Vị trí ${p} đang có ${cnt[p]} nếp, lật sang vị trí ${dst} cũng đang có ` +
            `${before} nếp. \`cnt[${dst}]\` thành bao nhiêu?`,
          [String(before + 1), String(before + cnt[p]), String(before)],
          1,
          `Cả nhóm ở vị trí ${p} đi cùng nhau nên cộng cnt[${p}] = ${cnt[p]} chứ không ` +
            `cộng 1: cnt[${dst}] = ${before} + ${cnt[p]} = ${cnt[dst]}.`,
        );
      }
    }

    if (flipLeft) lo = q;
    else hi = q;
    push(
      flipLeft ? LN.lo : LN.hi,
      `${flipLeft ? 'lo' : 'hi'} = ${q}: dải còn các vị trí ${lo}..${hi}. Sau ${no} lần ` +
        `gấp mới lật tổng cộng ${flipped} vị trí.`,
      board({}, {}, [{ index: q, label: 'q' }]),
      vars({ x: String(x), q: String(q) }),
    );
  });

  const result = cnt.slice(lo, hi + 1);
  if (result.join(' ') !== bruteCounts(N, FOLDS).join(' ')) throw new Error('lệch với cách trâu');
  const done: Record<number, CellState> = {};
  for (let p = lo; p <= hi; p++) done[p] = 'selected';
  push(
    LN.out,
    `In hi - lo + 1 = ${result.length} vị trí với số nếp ${result.join(' ')}. Cả ` +
      `${FOLDS.length} lần gấp chỉ lật ${flipped} vị trí, không quá N = ${N}: chi phí ` +
      'khấu hao.',
    board(done, {}, []),
    vars({}),
  );

  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'exam-bando-dsu',
  title: 'Bản đồ cổ: gộp vị trí bằng DSU, chỉ lật phần ngắn',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace: () => traceFor(SAMPLE_N, SAMPLE_FOLDS),
};

export default viz;
