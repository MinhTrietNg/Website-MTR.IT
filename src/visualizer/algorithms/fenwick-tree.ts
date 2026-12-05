import { inputInt, inputList } from '../customInput';
import type {
  AlgorithmVisualization,
  BoardRow,
  CellState,
  TraceStep,
  VizInputIssue,
  VizInputSpec,
  VizInputValues,
} from '../types';
import { EMPTY_GRAPH } from '../types';

const code = [
  'int n, bit[N];',
  '',
  '// lowbit(i): giá trị bit 1 thấp nhất của i',
  'int lowbit(int i) { return i & (-i); }',
  '',
  'void update(int i, int delta) {    // a[i] += delta',
  '    for (; i <= n; i += lowbit(i))',
  '        bit[i] += delta;',
  '}',
  '',
  'int query(int i) {                 // a[1] + ... + a[i]',
  '    int s = 0;',
  '    for (; i > 0; i -= lowbit(i))',
  '        s += bit[i];',
  '    return s;',
  '}',
  '',
  'int rangeSum(int l, int r) {',
  '    return query(r) - query(l - 1);',
  '}',
  '',
  'void build(int a[]) {',
  '    for (int i = 1; i <= n; i++)',
  '        update(i, a[i]);',
  '}',
  '',
  '// main: n = 12; build(a);',
  '//       query(11); update(5, 3); rangeSum(3, 10);',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const k = lines.findIndex((l) => l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};

/** Dữ liệu mẫu, ở dạng học sinh nhập: a[1..n] (a[0] bỏ trống) và ba thao tác. */
const SAMPLE = { a: [5, 2, 7, 1, 4, 6, 3, 8, 2, 5, 1, 9], q: 11, pos: 5, delta: 3, l: 3, r: 10 };
/** Số phần tử tối đa: bảng có một cột cho mỗi ô bit[i]. */
const N_MAX = 12;

/** Dữ liệu của lượt chạy: dữ liệu của em, hoặc dữ liệu mẫu khi không truyền `input`. */
function dataOf(input?: VizInputValues) {
  return {
    a: inputList(input, 'a', SAMPLE.a),
    q: inputInt(input, 'q', SAMPLE.q),
    pos: inputInt(input, 'pos', SAMPLE.pos),
    delta: inputInt(input, 'delta', SAMPLE.delta),
    l: inputInt(input, 'l', SAMPLE.l),
    r: inputInt(input, 'r', SAMPLE.r),
  };
}

const lowbit = (i: number): number => i & -i;
const segText = (i: number): string =>
  lowbit(i) === 1 ? String(i) : `${i - lowbit(i) + 1}-${i}`;
const segOf = (i: number): string => `[${i - lowbit(i) + 1}, ${i}]`;
/** "a[3]", "a[3] + a[4]" hoặc "a[3] + ... + a[8]". */
const sumText = (l: number, r: number): string =>
  l === r ? `a[${l}]` : r === l + 1 ? `a[${l}] + a[${r}]` : `a[${l}] + ... + a[${r}]`;
/** "+= 3" hoặc "-= 3" theo dấu của delta. */
const addText = (d: number): string => (d >= 0 ? `+= ${d}` : `-= ${-d}`);

/** Code với dữ liệu của em: chỉ hai dòng main đổi, số dòng giữ nguyên. */
function codeFor(input: VizInputValues): string {
  const d = dataOf(input);
  return code
    .replace('// main: n = 12;', `// main: n = ${d.a.length};`)
    .replace(
      '//       query(11); update(5, 3); rangeSum(3, 10);',
      `//       query(${d.q}); update(${d.pos}, ${d.delta}); rangeSum(${d.l}, ${d.r});`,
    );
}

/** Một ô chỉ số 1..n của "Dữ liệu của em". */
const indexField = (id: string, label: string, sample: number, hint: string) => ({
  id,
  label,
  kind: 'int' as const,
  default: sample,
  min: 1,
  max: N_MAX,
  rangeWhy: `vì mảng a đánh số từ 1 và có nhiều nhất ${N_MAX} phần tử`,
  hint,
});

const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Mảng a (a[1] đến a[n])',
      kind: 'int-list',
      default: SAMPLE.a,
      min: -9,
      max: 20,
      rangeWhy: 'để mỗi ô của bảng chỉ cần nhiều nhất 3 ký tự',
      minLength: 2,
      maxLength: N_MAX,
      lengthWhy: `vì bảng có ${N_MAX} cột, mỗi cột ứng với một ô bit[i]`,
      hint: `2 đến ${N_MAX} số từ -9 đến 20, cách nhau bằng dấu cách; n là số phần tử em nhập.`,
    },
    indexField('q', 'Tổng tiền tố: q của query(q)', SAMPLE.q, 'Tính a[1] + ... + a[q], cần q ≤ n.'),
    indexField('pos', 'Cập nhật: i của update(i, delta)', SAMPLE.pos, 'Vị trí được cộng thêm, cần i ≤ n.'),
    {
      id: 'delta',
      label: 'Cập nhật: delta của update(i, delta)',
      kind: 'int',
      default: SAMPLE.delta,
      min: -9,
      max: 9,
      rangeWhy: 'để giá trị trong bảng vẫn ngắn',
      hint: 'a[i] += delta; delta âm là trừ bớt.',
    },
    indexField('l', 'Tổng đoạn: l của rangeSum(l, r)', SAMPLE.l, 'Đầu đoạn, 1 ≤ l ≤ r.'),
    indexField('r', 'Tổng đoạn: r của rangeSum(l, r)', SAMPLE.r, 'Cuối đoạn, r ≤ n.'),
  ],
  check: (v) => {
    const issues: VizInputIssue[] = [];
    const n = Array.isArray(v.a) ? v.a.length : undefined;
    const need: Record<string, string> = {
      q: 'query(q) cần q ≤ n',
      pos: 'update(i, delta) cần i ≤ n',
      r: 'rangeSum(l, r) cần r ≤ n',
    };
    for (const id of ['q', 'pos', 'r']) {
      const x = v[id];
      if (n !== undefined && typeof x === 'number' && x > n) {
        issues.push({
          field: id,
          message: `${need[id]}: mảng a em nhập có n = ${n} phần tử nên không có a[${x}].`,
        });
      }
    }
    if (v.delta === 0) {
      issues.push({
        field: 'delta',
        message: 'delta = 0 thì update không làm đổi ô bit nào; hãy chọn delta khác 0 để thấy các ô thay đổi.',
      });
    }
    if (typeof v.l === 'number' && typeof v.r === 'number' && v.l > v.r) {
      issues.push({
        field: 'l',
        message: `l phải ≤ r để đoạn a[l..r] có ít nhất một phần tử; đang có l = ${v.l} > r = ${v.r}.`,
      });
    }
    return issues;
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

type Paint = Record<number, CellState>;

interface Frame {
  a?: Paint;
  bit?: Paint;
  seg?: Paint;
  ptr?: number;
  vars?: Record<string, string>;
  caption?: string;
}

function buildTrace(input?: VizInputValues): TraceStep[] {
  const data = dataOf(input);
  const N = data.a.length;
  const steps: TraceStep[] = [];
  const a = [0, ...data.a];
  const bit = Array<number>(N + 1).fill(0);
  const cols = Array.from({ length: N }, (_, k) => String(k + 1));
  let queryAdds = 0; // số bước s += bit[i] đã ghi, để chọn điểm dừng

  const mk = (vals: string[], p: Paint = {}) =>
    vals.map((value, k) => ({ value, state: p[k + 1] ?? ('default' as CellState) }));
  // Tô các ô a[l..r] với cùng một trạng thái.
  const range = (p: Paint, l: number, r: number, st: CellState) => {
    for (let k = l; k <= r; k++) p[k] = st;
  };

  const snap = (line: number, description: string, f: Frame) => {
    const idx = Array.from({ length: N }, (_, k) => k + 1);
    const rows: BoardRow[] = [
      { label: 'a', cells: mk(idx.map((k) => String(a[k])), f.a) },
      {
        label: 'bit',
        cells: mk(idx.map((k) => String(bit[k])), f.bit),
        pointers: f.ptr !== undefined && f.ptr >= 1 && f.ptr <= N
          ? [{ index: f.ptr - 1, label: 'i' }]
          : [],
      },
      { label: 'lowbit', cells: mk(idx.map((k) => String(lowbit(k))), f.seg) },
      { label: 'đoạn', cells: mk(idx.map(segText), f.seg) },
    ];
    steps.push({
      line,
      description,
      nodes: {},
      edges: {},
      structures: [],
      variables: { ...(f.vars ?? {}) },
      board: {
        rows,
        colLabels: cols,
        caption: f.caption ?? 'bit[i] lưu tổng a trên đoạn (i - lowbit(i), i]',
      },
    });
  };

  // Giới thiệu lowbit qua ví dụ i0: ô cuối nếu nó phụ trách hơn một phần tử, không thì ô
  // ngay trước (n ≥ 2 nên luôn có).
  const i0 = lowbit(N) > 1 ? N : N - 1;
  {
    const aP: Paint = {};
    range(aP, i0 - lowbit(i0) + 1, i0, 'window');
    snap(
      L('int lowbit'),
      `Bốn phần: xây BIT, query(${data.q}), update a[${data.pos}] ${addText(data.delta)}, ` +
        `rồi tổng đoạn [${data.l}, ${data.r}]. ` +
        'lowbit(i) = i & (-i) là bit 1 thấp nhất của i: ' +
        `${i0} = ${i0.toString(2)}₂ nên lowbit(${i0}) = ${lowbit(i0)}, ô bit[${i0}] phụ trách ` +
        `a[${i0 - lowbit(i0) + 1}..${i0}]. Hàng "đoạn" ghi ` +
        'đoạn từng ô bit phụ trách; ban đầu mọi bit[i] = 0.',
      { a: aP, seg: { [i0]: 'highlight' }, vars: { i: String(i0), 'lowbit(i)': String(lowbit(i0)) } },
    );
  }

  // Xây BIT bằng n lần update.
  for (let p = 1; p <= N; p++) {
    const chain: number[] = [];
    for (let i = p; i <= N; i += lowbit(i)) chain.push(i);
    if (p === 1) {
      const done: Paint = {};
      for (const i of chain) {
        bit[i] += a[p];
        const aP: Paint = {};
        range(aP, i - lowbit(i) + 1, i, 'window');
        aP[p] = 'active';
        const nxt = i + lowbit(i);
        snap(
          L('bit[i] += delta;'),
          `update(1, ${a[p]}): đoạn ${segOf(i)} của bit[${i}] chứa vị trí 1 nên bit[${i}] += ${a[p]}, thành ${bit[i]}. Nhảy tiếp i += lowbit(${i}) = ${lowbit(i)}, được i = ${nxt}${nxt > N ? ` > n nên dừng` : ''}.`,
          {
            a: aP,
            bit: { ...done, [i]: 'swap' },
            seg: { [i]: 'highlight' },
            ptr: i,
            vars: { i: String(i), delta: String(a[p]), 'lowbit(i)': String(lowbit(i)) },
            caption: `build: update(${p}, ${a[p]})`,
          },
        );
        done[i] = 'selected';
      }
    } else {
      const bP: Paint = {};
      const sP: Paint = {};
      for (const i of chain) {
        bit[i] += a[p];
        bP[i] = 'swap';
        sP[i] = 'highlight';
      }
      const last = chain[chain.length - 1];
      snap(
        L('update(i, a[i]);'),
        `update(${p}, ${a[p]}): i đi ${chain.join(' → ')} rồi ${last + lowbit(last)} > ${N} thì dừng. Chỉ ${chain.length} ô bit có đoạn chứa vị trí ${p} nên chỉ chúng được cộng ${a[p]}.`,
        {
          a: { [p]: 'active' },
          bit: bP,
          seg: sP,
          vars: { i: String(p), delta: String(a[p]) },
          caption: `build: update(${p}, ${a[p]})`,
        },
      );
    }
  }
  {
    // Hai ô ví dụ: ô lũy thừa của 2 lớn nhất (phụ trách cả tiền tố) và ô của phần giới thiệu.
    let p2 = 1;
    while (p2 * 2 <= N) p2 *= 2;
    const ex = [...new Set([p2, i0])];
    const seg: Paint = {};
    const bP: Paint = {};
    for (const i of ex) {
      seg[i] = 'highlight';
      bP[i] = 'selected';
    }
    snap(
      L('update(i, a[i]);'),
      `Xây xong BIT bằng ${N} lần update, mỗi lần O(log n). Ví dụ ` +
        `${ex.map((i) => `bit[${i}] = ${sumText(i - lowbit(i) + 1, i)} = ${bit[i]}`).join(', ')}.`,
      { seg, bit: bP },
    );
  }

  // Tổng tiền tố: nhảy i -= lowbit(i), ghi lại các ô đã cộng.
  const runQuery = (q: number, tag: string, base: Paint): number => {
    let s = 0;
    const taken: number[] = [];
    if (q === 0) {
      // rangeSum(1, r) gọi query(0): vòng lặp không chạy lần nào.
      snap(
        L('for (; i > 0; i -= lowbit(i))'),
        `${tag}query(0): l = 1 nên phần cần trừ là tổng rỗng. s = 0 và i = 0 nên vòng lặp ` +
          'không chạy lần nào, trả về 0.',
        { a: { ...base }, vars: { i: '0', s: '0' }, caption: 'query(0)' },
      );
      return 0;
    }
    snap(L('int s = 0;'), `${tag}query(${q}): cần tổng a[1..${q}]. Bắt đầu s = 0, i = ${q}.`, {
      a: { ...base },
      ptr: q,
      vars: { i: String(q), s: '0' },
      caption: `query(${q})`,
    });
    for (let i = q; i > 0; i -= lowbit(i)) {
      s += bit[i];
      const aP: Paint = { ...base };
      const bP: Paint = {};
      for (const t of taken) {
        range(aP, t - lowbit(t) + 1, t, 'selected');
        bP[t] = 'selected';
      }
      range(aP, i - lowbit(i) + 1, i, 'window');
      bP[i] = 'active';
      const nxt = i - lowbit(i);
      snap(
        L('s += bit[i];'),
        `bit[${i}] = ${bit[i]} là tổng đoạn ${segOf(i)}, cộng vào được s = ${s}. ${nxt > 0 ? `Phần còn thiếu là a[1..${nxt}], nên i -= lowbit(${i}) = ${lowbit(i)}, được i = ${nxt}.` : `Đã phủ hết a[1..${q}]. i -= ${lowbit(i)}, được i = 0 nên dừng.`}`,
        {
          a: aP,
          bit: bP,
          seg: { [i]: 'highlight' },
          ptr: i,
          vars: { i: String(i), s: String(s), 'lowbit(i)': String(lowbit(i)) },
          caption: `query(${q})`,
        },
      );
      // Điểm dừng: lần cộng thứ 2 và thứ 5 trên toàn trace (nhiễu: i - 1,
      // nhầm chiều với update, chia đôi).
      queryAdds += 1;
      if (queryAdds === 5) {
        // Cùng bước cộng, hỏi khía cạnh khác: tổng s sau lệnh cộng.
        askNext(
          steps[steps.length - 1],
          `Trong \`query(${q})\`, \`i = ${i}\` và \`bit[${i}] = ${bit[i]}\`. ` +
            'Sau lệnh `s += bit[i]`, s bằng mấy?',
          String(s),
          [String(bit[i]), String(s - bit[i]), String(s + lowbit(i))],
          2,
          `s cộng thêm bit[${i}] = ${bit[i]}: ${s - bit[i]} + ${bit[i]} = ${s}.`,
        );
      } else if (queryAdds === 2) {
        askNext(
          steps[steps.length - 1],
          `Trong \`query(${q})\`, \`i = ${i}\` (${i.toString(2)}₂). Sau \`s += bit[i]\` ` +
            'và `i -= lowbit(i)`, i bằng mấy?',
          String(nxt),
          [String(i - 1), String(i + lowbit(i)), String(Math.floor(i / 2))],
          queryAdds === 2 ? 1 : 3,
          `lowbit(${i}) = ${lowbit(i)}, nên i -= ${lowbit(i)} còn ${nxt}: xóa bit 1 ` +
            'thấp nhất. Cộng thêm lowbit là chiều của update.',
        );
      }
      taken.push(i);
    }
    const aP: Paint = { ...base };
    const bP: Paint = {};
    for (const t of taken) {
      range(aP, t - lowbit(t) + 1, t, 'selected');
      bP[t] = 'selected';
    }
    snap(
      L('return s;'),
      `query(${q}) = ${taken.map((t) => `bit[${t}]`).join(' + ')} = ${s}. Chỉ ${taken.length} ô bit ghép khít thành a[1..${q}] (mỗi lần nhảy xóa một bit 1 của i).`,
      { a: aP, bit: bP, vars: { s: String(s) }, caption: `query(${q})` },
    );
    return s;
  };

  const q11 = runQuery(data.q, '', {});

  // Cập nhật điểm: a[pos] += delta.
  const { pos, delta } = data;
  a[pos] += delta;
  snap(
    L('void update'),
    `update(${pos}, ${delta}): a[${pos}] ${delta >= 0 ? 'tăng' : 'giảm'} ${Math.abs(delta)} thành ${a[pos]}. Phải sửa mọi ô bit có đoạn chứa vị trí ${pos}; đi lên bằng i += lowbit(i).`,
    { a: { [pos]: 'swap' }, ptr: pos, vars: { i: String(pos), delta: String(delta) }, caption: `update(${pos}, ${delta})` },
  );
  {
    const done: Paint = {};
    let i = pos;
    let hop = 0; // thứ tự ô trên đường đi lên
    for (; i <= N; i += lowbit(i)) {
      const oldBit = bit[i];
      bit[i] += delta;
      const aP: Paint = {};
      range(aP, i - lowbit(i) + 1, i, 'window');
      aP[pos] = 'swap';
      snap(
        L('bit[i] += delta;'),
        `Đoạn ${segOf(i)} chứa vị trí ${pos} nên bit[${i}] += ${delta}, thành ${bit[i]}. Ô kế tiếp có đoạn lớn hơn và cũng chứa vị trí ${pos}: i += ${lowbit(i)}, được i = ${i + lowbit(i)}.`,
        {
          a: aP,
          bit: { ...done, [i]: 'swap' },
          seg: { [i]: 'highlight' },
          ptr: i,
          vars: { i: String(i), delta: String(delta), 'lowbit(i)': String(lowbit(i)) },
          caption: `update(${pos}, ${delta})`,
        },
      );
      // Điểm dừng: ô thứ hai trên đường đi lên (nhiễu: quên cộng, gán bằng delta).
      hop += 1;
      if (hop === 2) {
        askNext(
          steps[steps.length - 1],
          `\`update(${pos}, ${delta})\` tới \`i = ${i}\`, đang có \`bit[${i}] = ${oldBit}\`. ` +
            `Sau lệnh \`bit[i] += delta\`, \`bit[${i}]\` bằng mấy?`,
          String(bit[i]),
          [String(oldBit), String(delta), String(a[i] + delta)],
          2,
          `bit[${i}] là tổng đoạn ${segOf(i)}, đoạn này chứa vị trí ${pos} nên ` +
            `tăng đúng ${delta}: ${oldBit} + ${delta} = ${bit[i]}.`,
        );
      }
      done[i] = 'selected';
    }
    snap(
      L('for (; i <= n; i += lowbit(i))'),
      `i = ${i} > n = ${N} nên dừng. Chỉ sửa ${Object.keys(done).length} ô (${Object.keys(done).map((k) => `bit[${k}]`).join(', ')}) thay vì cả mảng tổng tiền tố.`,
      { a: { [pos]: 'swap' }, bit: done, vars: { i: String(i) }, caption: `update(${pos}, ${delta})` },
    );
  }

  // Tổng đoạn [l, r] = query(r) - query(l - 1).
  const { l, r } = data;
  const win: Paint = {};
  range(win, l, r, 'window');
  snap(
    L('return query(r) - query(l - 1);'),
    l > 1
      ? `rangeSum(${l}, ${r}): tổng a[${l}..${r}] = tổng a[1..${r}] trừ tổng a[1..${l - 1}], nên gọi query(${r}) và query(${l - 1}).`
      : `rangeSum(1, ${r}): đoạn bắt đầu từ 1 nên tổng a[1..${r}] chính là query(${r}); code vẫn gọi query(${r}) rồi trừ query(0) = 0.`,
    { a: win, vars: { l: String(l), r: String(r) }, caption: `rangeSum(${l}, ${r})` },
  );
  const qr = runQuery(r, `rangeSum(${l}, ${r}) gọi `, {});
  const ql = runQuery(l - 1, `rangeSum(${l}, ${r}) gọi `, {});
  const ans = qr - ql;
  {
    const aP: Paint = {};
    range(aP, 1, l - 1, 'muted');
    range(aP, l, r, 'selected');
    snap(
      L('return query(r) - query(l - 1);'),
      `rangeSum(${l}, ${r}) = query(${r}) - query(${l - 1}) = ${qr} - ${ql} = ${ans}, đúng bằng ${sumText(l, r)}` +
        (l <= pos && pos <= r
          ? ` (đã tính cả a[${pos}] mới = ${a[pos]}).`
          : `. a[${pos}] vừa đổi nằm ngoài đoạn nên không ảnh hưởng.`),
      { a: aP, vars: { l: String(l), r: String(r), kq: String(ans) }, caption: `rangeSum(${l}, ${r})` },
    );
    // Điểm dừng: kết quả rangeSum (nhiễu: trừ query(l), cộng thay trừ).
    const sumTo = (k: number): number => a.slice(1, k + 1).reduce((x, y) => x + y, 0);
    askNext(
      steps[steps.length - 1],
      `\`query(${r}) = ${qr}\`, \`query(${l - 1}) = ${ql}\`. ` +
        `\`rangeSum(${l}, ${r})\` trả về mấy?`,
      String(ans),
      [String(qr - sumTo(l)), String(qr + ql), String(qr)],
      2,
      `Tổng a[${l}..${r}] = tổng a[1..${r}] - tổng a[1..${l - 1}]. Trừ query(${l}) ` +
        `sẽ mất luôn a[${l}].`,
    );
  }

  snap(
    L('// main'),
    `Tổng kết: query(${data.q}) = ${q11}; sau update(${pos}, ${delta}) thì rangeSum(${l}, ${r}) = ${ans}. Mỗi thao tác chỉ đi qua tối đa ⌈log₂ n⌉ + 1 ô, vì mỗi bước thêm hoặc xóa một bit thấp nhất của i.`,
    { caption: 'Mỗi thao tác O(log n)' },
  );

  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'fenwick-tree',
  title: 'Cây chỉ số nhị phân (Fenwick tree / BIT)',
  code,
  stage: 'board',
  graph: EMPTY_GRAPH,
  input,
  codeFor,
  buildTrace,
};

export default viz;
