/**
 * Kho đề, bài "Giá trị GCDS" (subtask 5): gom theo ước chung với mảng S[d].
 *
 * Bước nhảy so với các subtask trước: không xét từng cặp rồi tìm ước chung, mà
 * cố định ước d. Mỗi phần tử v mới chỉ cần đi qua các ước của nó; với mỗi ước d,
 * S[d] đã gom sẵn tổng a_i / d của mọi phần tử chia hết cho d.
 */
import type {
  AlgorithmVisualization,
  BoardView,
  CellState,
  StructureView,
  TraceStep,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = `// S[d]: tổng a_i / d trên các phần tử đang có chia hết cho d
// (lược phần lấy dư cho MOD của lời giải đầy đủ)
void add(int v) {                     // thêm một phần tử có giá trị v
    long long s = 0;
    for (int d : divs[v]) {           // mọi ước d của v, từ sàng ước
        long long c = v / d;          // lời giải đầy đủ lấy ước đếm từ cuối
        s += c * S[d];                // v ghép với mọi phần tử chia hết cho d
        S[d] += c;
    }
    total += s;
}

void removeValue(int v) {             // bỏ một phần tử có giá trị v
    long long s = 0;
    for (int d : divs[v]) {
        long long c = v / d;
        S[d] -= c;                    // rút v khỏi S[d] trước
        s += c * S[d];                // rồi mới trừ các cặp của nó
    }
    total -= s;
}

for (int &x : a) { cin >> x; add(x); }
cout << total << '\\n';
while (q--) {
    cin >> x >> y; x--;
    removeValue(a[x]);
    a[x] = y;
    add(y);
    cout << total << '\\n';
}`;

/** Dãy mẫu và một lần cập nhật (vị trí tính từ 1, giá trị mới). */
const SAMPLE_A = [4, 6, 2];
const SAMPLE_UPDATES: readonly (readonly [number, number])[] = [[1, 3]];

/** Các ước của v, tăng dần. */
function divisorsOf(v: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= v; d++) if (v % d === 0) out.push(d);
  return out;
}

/**
 * Sinh trace cho dãy `A` và các cập nhật `UPDATES`. Tách tham số để test đối
 * chiếu các dòng in ra với cách tính theo định nghĩa; trang chỉ dùng dữ liệu mẫu.
 * Dữ liệu nhỏ nên bỏ phần lấy dư của lời giải gốc.
 */
export function traceFor(
  A: readonly number[],
  UPDATES: readonly (readonly [number, number])[],
): TraceStep[] {
  const lines = code.split('\n');
  const L = (needle: string, from = 0): number => {
    const k = lines.findIndex((l, idx) => idx >= from && l.includes(needle));
    if (k < 0) throw new Error(needle);
    return k + 1;
  };
  const rm = L('void removeValue');
  const LN = {
    addHead: [L('void add(int v)'), L('for (int d : divs[v])')],
    addPair: [L('long long c = v / d;'), L('s += c * S[d];'), L('S[d] += c;')],
    addTotal: L('total += s;'),
    rmHead: [rm, L('for (int d : divs[v])', rm)],
    rmPair: [L('long long c = v / d;', rm), L('S[d] -= c;'), L('s += c * S[d];', rm)],
    rmTotal: L('total -= s;'),
    readAll: L('for (int &x : a)'),
    print0: L("cout << total << '\\n';"),
    update: [L('cin >> x >> y'), L('removeValue(a[x]);')],
    assignAdd: [L('a[x] = y;'), L('add(y);')],
    print: L("cout << total << '\\n';", L('add(y);')),
  };

  let maxV = Math.max(...A);
  for (const [, y] of UPDATES) maxV = Math.max(maxV, y);
  const S = new Array<number>(maxV + 1).fill(0);
  const a = [...A];
  let total = 0;
  let afterRemove = 0;
  const printed: number[] = [];

  const steps: TraceStep[] = [];
  const board = (v: number | null, marks: Record<number, CellState>): BoardView => {
    const cols = Array.from({ length: maxV }, (_, k) => k + 1);
    return {
      rows: [
        {
          label: 'v / d',
          cells: cols.map((d) => ({
            value: v !== null && v % d === 0 ? String(v / d) : '·',
            state: v !== null && v % d === 0 ? (marks[d] ?? 'window') : 'muted',
          })),
        },
        { label: 'S', cells: cols.map((d) => ({ value: String(S[d]), state: marks[d] ?? 'default' })) },
      ],
      colLabels: cols.map(String),
      caption: 'Cột là ước d; ô sáng ở hàng trên là ước của v',
    };
  };
  const arr = (hot: number | null, state: 'active' | 'new' | 'removed' = 'active'): StructureView => ({
    kind: 'array',
    title: 'a',
    items: a.map((x, i) => ({
      label: String(i + 1),
      value: String(x),
      state: i === hot ? state : 'default',
    })),
  });
  const push = (
    line: number | number[],
    description: string,
    b: BoardView,
    st: StructureView,
    more: Record<string, string>,
  ): void => {
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [st],
      variables: { ...more, total: String(total), 'đã in': printed.join(' ') || '(chưa)' },
      board: b,
    });
  };
  const ask = (prompt: string, choices: string[], answer: number, explain: string): void => {
    steps[steps.length - 1].predict = { prompt, choices, answer, explain };
  };

  /** Thêm (sign = 1) hoặc bỏ (sign = -1) một phần tử giá trị v ở vị trí idx. */
  const run = (v: number, idx: number, sign: 1 | -1, tag: string): void => {
    const divs = divisorsOf(v);
    push(
      sign > 0 ? LN.addHead : LN.rmHead,
      `${sign > 0 ? 'add' : 'removeValue'}(${v}): ${v} có ${divs.length} ước ` +
        `${divs.join(', ')}. Chỉ các cột này bị đụng tới, các cột khác giữ nguyên.`,
      board(v, {}),
      arr(idx, sign > 0 ? 'new' : 'removed'),
      { v: String(v), s: '0' },
    );
    if (tag === 'add2') {
      ask(
        `add(${v}) sẽ đi qua những cột d nào của bảng?`,
        [`Mọi d từ 1 đến ${maxV}`, divs.map((d) => `d = ${d}`).join(' và '), `Chỉ d = ${v}`],
        1,
        `Vòng for chỉ đi qua divs[${v}], các ước của ${v}: ${divs.join(' và ')}. Phần tử ` +
          `${v} chỉ ghép được với ước chung là ước của chính nó.`,
      );
    }
    let s = 0;
    let askedWho = false;
    for (const d of divs) {
      const c = v / d;
      // Câu hỏi "ai góp vào S[d]": chỉ hỏi khi có cả phần tử góp và không góp.
      const others = a.filter((_, j) => j !== idx);
      const giver = others.filter((x) => x % d === 0);
      const nonGiver = others.filter((x) => x % d !== 0);
      const askWho =
        tag === 'upd' && d > 1 && !askedWho && giver.length > 0 && nonGiver.length > 0;
      const sBefore = S[d];
      let text: string;
      if (sign > 0) {
        const before = S[d];
        s += c * before;
        S[d] += c;
        text =
          `d = ${d}, c = ${v} / ${d} = ${c}: s += ${c} × S[${d}] = ${c} × ${before} = ` +
          `${c * before}, rồi S[${d}] = ${before} + ${c} = ${S[d]}. s = ${s}.`;
      } else {
        const before = S[d];
        S[d] -= c;
        s += c * S[d];
        text =
          `d = ${d}, c = ${c}: rút trước S[${d}] = ${before} - ${c} = ${S[d]}, rồi ` +
          `s += ${c} × ${S[d]} = ${c * S[d]}. s = ${s}.`;
      }
      push(
        sign > 0 ? LN.addPair : LN.rmPair,
        text,
        board(v, { [d]: 'swap' }),
        arr(idx, sign > 0 ? 'new' : 'removed'),
        { v: String(v), d: String(d), s: String(s) },
      );
      if (askWho) {
        askedWho = true;
        ask(
          `Trước khi thêm ${v}, S[${d}] = ${sBefore}. Số ${sBefore} này do phần tử nào của dãy góp vào?`,
          [
            `Chỉ phần tử ${giver.join(', ')}`,
            `Cả ${others.join(' và ')}`,
            `Chỉ phần tử ${nonGiver.join(', ')}`,
          ],
          0,
          `Chỉ ${giver.join(', ')} chia hết cho ${d}, góp ${giver.map((x) => `${x} / ${d} = ${x / d}`).join(', ')}. ` +
            `Vậy ${v} ghép với ${giver.join(', ')} qua ước chung ${d}.`,
        );
      }
      if (tag === 'add1' && d === 1) {
        const before = S[1] - c;
        ask(
          `Thêm ${v}, đang xét d = 1 với S[1] = ${before}. Lượng cộng vào s là bao nhiêu?`,
          [String(c), String(before), String(c * before), String(c + before)],
          2,
          `Mọi phần tử chia hết cho 1. Cộng ${v} / 1 × S[1] = ${c} × ${before} = ` +
            `${c * before}, đúng bằng tổng tích ${v} với từng phần tử đang có (ước chung 1).`,
        );
      }
      if (tag === 'rm' && d === 1) {
        const before = S[1] + c;
        ask(
          `Bỏ ${v} khi S[1] = ${before}. Lượng cộng vào s ở d = 1 (để trừ khỏi total) là bao nhiêu?`,
          [String(c * before), String(c * S[1]), String(before), String(c)],
          1,
          `Rút ${v} khỏi S[1] trước: ${before} - ${c} = ${S[1]}, rồi lấy ${c} × ${S[1]} = ` +
            `${c * S[1]}. Lấy ${c} × ${before} là ghép ${v} với chính nó.`,
        );
      }
    }
    if (sign > 0) total += s;
    else total -= s;
    push(
      sign > 0 ? LN.addTotal : LN.rmTotal,
      `total ${sign > 0 ? '+' : '-'}= ${s}: tổng f giữa ${v} và mọi phần tử ` +
        `${sign > 0 ? 'đang có' : 'còn lại'}. total = ${total}.`,
      board(v, {}),
      arr(idx, sign > 0 ? 'new' : 'removed'),
      { v: String(v), s: String(s) },
    );
  };

  push(
    LN.readAll,
    `Mọi S[d] = 0, total = 0. Thêm lần lượt từng phần tử của a; mỗi cặp i < j được ` +
      'tính đúng một lần, lúc thêm phần tử đứng sau.',
    board(null, {}),
    arr(null),
    {},
  );
  A.forEach((v, i) => run(v, i, 1, i === 1 ? 'add1' : i === 2 ? 'add2' : ''));
  printed.push(total);
  push(LN.print0, `Dãy ban đầu xong: in total = ${total}.`, board(null, {}), arr(null), {});

  UPDATES.forEach(([x, y], t) => {
    const idx = x - 1;
    const old = a[idx];
    push(
      LN.update,
      `Cập nhật a[${x}] = ${y}: bỏ giá trị cũ ${old} trước, rồi thêm ${y}. Không cần ` +
        'xét lại các cặp không chứa vị trí này.',
      board(null, {}),
      arr(idx, 'removed'),
      { x: String(x), y: String(y) },
    );
    run(old, idx, -1, t === 0 ? 'rm' : '');
    afterRemove = total;
    a[idx] = y;
    run(y, idx, 1, t === 0 ? 'upd' : '');
    printed.push(total);
    push(
      [...LN.assignAdd, LN.print],
      `Sau cập nhật ${t + 1}: in total = ${total}.`,
      board(null, {}),
      arr(idx, 'new'),
      {},
    );
  });

  const last = steps[steps.length - 1];
  last.description =
    `Sau cập nhật ${UPDATES.length}: in total = ${total}. Mỗi lần thêm hay bỏ chỉ đi qua ` +
    'các ước của một số, không duyệt cặp nào.';
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'exam-gcds-divisors',
  title: 'Giá trị GCDS: gom theo ước chung với S[d]',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  buildTrace: () => traceFor(SAMPLE_A, SAMPLE_UPDATES),
};

export default viz;
