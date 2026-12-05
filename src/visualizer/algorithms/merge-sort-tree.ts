import { inputList, inputTuples, toTuples } from '../customInput';
import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  EdgeState,
  NodeState,
  TraceStep,
  VizEdge,
  VizGraph,
  VizInputIssue,
  VizInputSpec,
  VizInputValues,
  VizNode,
} from '../types';

const code = [
  'vector<int> t[4 * N];  // t[v] đã sắp tăng',
  '',
  'void build(int v, int lo, int hi) {',
  '    if (lo == hi) { t[v] = {a[lo]}; return; }',
  '    int mid = (lo + hi) / 2;',
  '    build(2 * v, lo, mid);',
  '    build(2 * v + 1, mid + 1, hi);',
  '    auto &A = t[2 * v], &B = t[2 * v + 1];',
  '    t[v].resize(hi - lo + 1);',
  '    merge(A.begin(), A.end(), B.begin(),',
  '          B.end(), t[v].begin());  // trộn',
  '}',
  '',
  '// Đếm số phần tử <= k trong a[l..r]',
  'int query(int v, int lo, int hi,',
  '          int l, int r, int k) {',
  '    if (r < lo || hi < l) return 0;  // ngoài',
  '    if (l <= lo && hi <= r) {        // nằm trọn',
  '        auto &T = t[v];',
  '        return upper_bound(T.begin(), T.end(), k)',
  '               - T.begin();',
  '    }',
  '    int m = (lo + hi) / 2;  // cắt dở',
  '    return query(2 * v, lo, m, l, r, k)',
  '         + query(2 * v + 1, m + 1, hi, l, r, k);',
  '}',
  '',
  '// main: a[1..8] = {5, 2, 6, 1, 4, 3, 2, 7};',
  '// build(1, 1, 8);',
  '// query(1, 1, 8, 2, 7, 3);',
  '// query(1, 1, 8, 1, 6, 4);',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const i = lines.findIndex((l) => l.includes(needle));
  if (i < 0) throw new Error(needle);
  return i + 1;
};

/**
 * Dữ liệu mẫu, ở dạng học sinh nhập: a[1..8] theo đúng ví dụ của bài học và hai
 * truy vấn (l, r, k); truy vấn đầu là ví dụ chạy tay trong bài học.
 */
const SAMPLE = {
  a: [5, 2, 6, 1, 4, 3, 2, 7],
  queries: [
    [2, 7, 3],
    [1, 6, 4],
  ],
};
/** Số phần tử tối đa: badge của gốc ghi cả dãy đã sắp, 8 số là vừa bề ngang điện thoại. */
const N_MAX = 8;

/** Dữ liệu của lượt chạy: dữ liệu của em, hoặc dữ liệu mẫu khi không truyền `input`. */
function dataOf(input?: VizInputValues) {
  return {
    a: inputList(input, 'a', SAMPLE.a),
    queries: inputTuples(input, 'queries', 3, SAMPLE.queries) as [number, number, number][],
  };
}

/**
 * Hình cây của mảng a[1..n]: đoạn [lo, hi] của từng nút (theo đúng cách chia của
 * build), danh sách id nút và cảnh vẽ. Lá cách đều trên x 6..94, nút trong nằm
 * giữa đoạn của nó.
 */
function shapeOf(N: number) {
  const SEG: Record<number, [number, number]> = {};
  const fillSeg = (v: number, lo: number, hi: number) => {
    SEG[v] = [lo, hi];
    if (lo === hi) return;
    const mid = Math.floor((lo + hi) / 2);
    fillSeg(2 * v, lo, mid);
    fillSeg(2 * v + 1, mid + 1, hi);
  };
  fillSeg(1, 1, N);
  const IDS = Object.keys(SEG)
    .map(Number)
    .sort((x, y) => x - y);
  const segLabel = (v: number): string => {
    const [lo, hi] = SEG[v];
    return lo === hi ? String(lo) : `${lo}-${hi}`;
  };
  const nodes: VizNode[] = IDS.map((v) => {
    const d = Math.floor(Math.log2(v));
    const [lo, hi] = SEG[v];
    const x = 6 + ((lo + hi) / 2 - 1) * (88 / (N - 1));
    return { id: String(v), label: segLabel(v), x: Math.round(x * 10) / 10, y: 8 + d * 17 };
  });
  const edges: VizEdge[] = IDS.filter((v) => v > 1).map((v) => ({
    id: `${v >> 1}-${v}`,
    from: String(v >> 1),
    to: String(v),
  }));
  const graph: VizGraph = { directed: false, nodes, edges };
  return { SEG, IDS, edges, graph };
}

const graph = shapeOf(SAMPLE.a.length).graph;

/** Code với dữ liệu của em: chỉ bốn dòng main đổi, số dòng giữ nguyên. */
function codeFor(input: VizInputValues): string {
  const { a, queries } = dataOf(input);
  const n = a.length;
  const out = code.split('\n');
  const at = out.indexOf('// main: a[1..8] = {5, 2, 6, 1, 4, 3, 2, 7};');
  out[at] = `// main: a[1..${n}] = {${a.join(', ')}};`;
  out[at + 1] = `// build(1, 1, ${n});`;
  for (let k = 0; k < 2; k++) {
    const q = queries[k];
    out[at + 2 + k] = q ? `// query(1, 1, ${n}, ${q.join(', ')});` : '';
  }
  return out.join('\n');
}

const input: VizInputSpec = {
  fields: [
    {
      id: 'a',
      label: 'Mảng a (a[1] đến a[n])',
      kind: 'int-list',
      default: SAMPLE.a,
      min: 0,
      max: 9,
      rangeWhy: 'vì badge mỗi nút ghi cả dãy đã sắp, số một chữ số mới vừa chỗ',
      minLength: 2,
      maxLength: N_MAX,
      lengthWhy: `vì badge của gốc ghi đủ n số, quá ${N_MAX} số thì tràn bề ngang điện thoại`,
      hint: `2 đến ${N_MAX} số từ 0 đến 9; n là số phần tử em nhập.`,
    },
    {
      id: 'queries',
      label: 'Truy vấn: mỗi dòng "l r k"',
      kind: 'int-tuples',
      size: 3,
      noun: 'truy vấn',
      default: SAMPLE.queries,
      min: 1,
      max: N_MAX,
      rangeWhy: `vì mảng a đánh số từ 1 và có nhiều nhất ${N_MAX} phần tử`,
      parts: [
        { name: 'l' },
        { name: 'r' },
        { name: 'k', min: 0, max: 9, rangeWhy: 'vì mọi a[i] nằm trong 0..9: k lớn hơn 9 thì luôn đếm được cả đoạn, k âm thì luôn được 0, không có gì mới để xem' },
      ],
      minLength: 1,
      maxLength: 2,
      lengthWhy: 'vì code main có chỗ cho hai lời gọi query',
      hint: 'Mỗi dòng một truy vấn: đếm số phần tử ≤ k trong a[l..r], cần 1 ≤ l ≤ r ≤ n. Một hoặc hai dòng.',
    },
  ],
  check: (v) => {
    const issues: VizInputIssue[] = [];
    if (!Array.isArray(v.queries)) return issues;
    const n = Array.isArray(v.a) ? v.a.length : undefined;
    const qs = toTuples(v.queries, 3);
    for (let k = 0; k < qs.length; k++) {
      const [l, r] = qs[k];
      const name = k === 0 ? 'Truy vấn đầu tiên' : `Truy vấn thứ ${k + 1}`;
      if (l > r) {
        issues.push({
          field: 'queries',
          message: `${name} (${qs[k].join(' ')}): l phải ≤ r để đoạn a[l..r] có ít nhất một phần tử; đang có l = ${l} > r = ${r}.`,
        });
        break;
      }
      if (n !== undefined && r > n) {
        issues.push({
          field: 'queries',
          message: `${name} (${qs[k].join(' ')}): r = ${r} vượt n = ${n}, mảng a em nhập không có a[${r}].`,
        });
        break;
      }
    }
    return issues;
  },
};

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

/** Ba cách phân loại nút trong truy vấn, dùng làm lựa chọn câu hỏi. */
const KIND = ['Ngoài đoạn: trả về 0', 'Nằm trọn: tìm nhị phân', 'Cắt dở: gọi xuống hai con'];

/** Số đếm bằng chữ cho câu mở đầu ("Tám lá"), n từ 2 đến 8. */
const COUNT_WORD = ['', 'Một', 'Hai', 'Ba', 'Bốn', 'Năm', 'Sáu', 'Bảy', 'Tám'];

function buildTrace(input?: VizInputValues): TraceStep[] {
  const data = dataOf(input);
  const N = data.a.length;
  /** a[1..n]; a[0] không dùng. */
  const A = [0, ...data.a];
  const QUERIES = data.queries;
  const { SEG, IDS, edges } = shapeOf(N);
  const steps: TraceStep[] = [];
  // Đánh dấu sự kiện đã hỏi để chọn điểm dừng "đoán bước kế".
  let askedMerge = false;
  let askedOut = false;
  let askedSplit = false;
  let askedUb = false;
  const t: Record<number, number[]> = {};
  const stack: number[] = [];
  let inQuery = false;
  const outside = new Set<number>();
  const split = new Set<number>();
  const taken = new Set<number>();
  let focus = -1; // nút có dãy hiện ở hàng t[v]
  let ub = -1; // vị trí upper_bound trên t[focus]
  let res = 0;
  let QL = 0;
  let QR = 0;
  let QK = 0;
  let vars: Record<string, string> = {};

  const snap = (line: number | number[], description: string, extra: Record<number, NodeState> = {}) => {
    const ns: Record<string, NodeState> = {};
    const es: Record<string, EdgeState> = {};
    const badges: Record<string, string> = {};
    const cur = stack.length ? stack[stack.length - 1] : -1;
    for (const v of IDS) {
      let st: NodeState = t[v] ? 'default' : 'muted';
      if (inQuery) {
        st = 'default';
        if (outside.has(v)) st = 'muted';
        if (split.has(v)) st = 'visited';
        if (taken.has(v)) st = 'highlight';
      }
      if (stack.includes(v)) st = 'frontier';
      if (v === cur) st = 'active';
      ns[String(v)] = st;
      if (t[v]) badges[String(v)] = t[v].join(' ');
    }
    for (const [k, s] of Object.entries(extra)) ns[String(k)] = s;
    for (const e of edges) {
      const c = Number(e.to);
      let st: EdgeState = t[c] ? 'default' : 'muted';
      if (inQuery && outside.has(c)) st = 'rejected';
      if (inQuery && taken.has(c)) st = 'highlight';
      if (stack.includes(c)) st = 'tree';
      es[e.id] = st;
    }
    const aCells: BoardCell[] = [];
    for (let i = 1; i <= N; i++) {
      let state: BoardCell['state'] = 'default';
      if (inQuery) {
        state = i >= QL && i <= QR ? 'window' : 'muted';
        for (const v of taken) if (SEG[v][0] <= i && i <= SEG[v][1]) state = 'selected';
      }
      if (focus > 0 && SEG[focus][0] <= i && i <= SEG[focus][1]) state = 'compare';
      aCells.push({ value: String(A[i]), state });
    }
    const rows: BoardRow[] = [{ label: 'a', cells: aCells }];
    if (focus > 0 && t[focus]) {
      const cells: BoardCell[] = t[focus].map((x, j) => {
        let state: BoardCell['state'] = 'swap';
        if (ub >= 0) state = j < ub ? 'selected' : 'muted';
        return { value: String(x), state };
      });
      const row: BoardRow = { label: `t[${focus}]`, cells };
      if (ub >= 0) row.pointers = [{ index: ub, label: 'ub' }];
      rows.push(row);
    }
    steps.push({
      line,
      description,
      nodes: ns,
      edges: es,
      badges,
      structures: [
        {
          kind: 'stack',
          title: 'Ngăn xếp đệ quy',
          items: stack.map((v, k) => ({
            label: inQuery
              ? `query(${v}, ${SEG[v][0]}, ${SEG[v][1]})`
              : `build(${v}, ${SEG[v][0]}, ${SEG[v][1]})`,
            state: k === stack.length - 1 ? 'active' : 'default',
          })),
        },
      ],
      variables: { ...vars },
      board: {
        rows,
        colLabels: Array.from({ length: N }, (_, i) => String(i + 1)),
        caption: inQuery
          ? `Truy vấn l = ${QL}, r = ${QR}, k = ${QK}`
          : `Dãy a[1..${N}] và dãy đã sắp của nút đang xét`,
      },
    });
  };

  snap(
    L('vector<int> t[4 * N];'),
    `a = [${A.slice(1).join(', ')}]. Mỗi nút lưu mọi phần tử của đoạn nó quản lý, đã sắp ` +
      'tăng dần. Nhãn nút là đoạn chỉ số, badge là dãy đã sắp.',
  );

  // build: lá giữ một phần tử, nút trong trộn hai con.
  const build = (v: number) => {
    const [lo, hi] = SEG[v];
    stack.push(v);
    if (lo === hi) {
      t[v] = [A[lo]];
    } else {
      build(2 * v);
      build(2 * v + 1);
      const left = t[2 * v];
      const right = t[2 * v + 1];
      const merged: number[] = [];
      let i = 0;
      let j = 0;
      while (i < left.length || j < right.length) {
        if (j >= right.length || (i < left.length && left[i] <= right[j])) merged.push(left[i++]);
        else merged.push(right[j++]);
      }
      t[v] = merged;
      focus = v;
      ub = -1;
      vars = { v: String(v), lo: String(lo), hi: String(hi) };
      snap(
        L('B.end(), t[v].begin());'),
        `Nút ${v} (đoạn ${lo}-${hi}) trộn [${left.join(', ')}] với [${right.join(', ')}] ` +
          `thành [${merged.join(', ')}], tốn ${merged.length} phép chép.`,
        { [2 * v]: 'visited', [2 * v + 1]: 'visited' },
      );
      if (!askedMerge && left.length >= 2 && right.length >= 2) {
        // Mô phỏng phép trộn để biết phần tử thứ 3 của t[v] đến từ con nào.
        const from: string[] = [];
        for (let x = 0, y = 0; x < left.length || y < right.length; ) {
          const takeLeft = y >= right.length || (x < left.length && left[x] <= right[y]);
          from.push(takeLeft ? 'trái' : 'phải');
          if (takeLeft) x++;
          else y++;
        }
        const third = merged[2];
        const side = from[2];
        const other = side === 'trái' ? 'phải' : 'trái';
        const at = (s: string) => `${third}, lấy từ con ${s} t[${s === 'trái' ? 2 * v : 2 * v + 1}]`;
        askedMerge = attachPredict(
          steps,
          `Nút ${v} (đoạn ${lo}-${hi}) trộn [${left.join(', ')}] với [${right.join(', ')}]. ` +
            `Phần tử thứ 3 của t[${v}] (đếm từ 1) là số nào, lấy từ con nào?`,
          at(side),
          [at(other), `${merged[1]}, lấy từ con ${side} t[${side === 'trái' ? 2 * v : 2 * v + 1}]`, `${merged[3]}, lấy từ con ${other} t[${other === 'trái' ? 2 * v : 2 * v + 1}]`],
          1,
          'merge so hai phần tử đầu của hai dãy đã sắp rồi lấy số nhỏ hơn, lặp lại; ' +
            `lần lấy thứ 3 cho ${third}, nằm ở con ${side}.`,
        );
      }
    }
    stack.pop();
  };
  // Lá được tính trước để cảnh rút gọn: một bước cho mọi lá.
  for (const v of IDS) if (SEG[v][0] === SEG[v][1]) t[v] = [A[SEG[v][0]]];
  focus = -1;
  snap(
    L('if (lo == hi) { t[v] = {a[lo]}; return; }'),
    `${COUNT_WORD[N]} lá, mỗi lá giữ đúng một phần tử a[lo]. Dãy một phần tử luôn đã sắp.`,
  );
  for (const v of IDS) if (SEG[v][0] !== SEG[v][1]) delete t[v];
  build(1);
  focus = -1;
  vars = {};
  // n là lũy thừa của 2 thì mọi lá cùng tầng và tầng nào cũng chứa đủ n phần tử.
  const levels = Math.floor(Math.log2(IDS[IDS.length - 1])) + 1;
  snap(
    L('void build(int v, int lo, int hi)'),
    (N & (N - 1)) === 0
      ? `Dựng xong. Mỗi tầng chứa đúng ${N} phần tử, cây có ${levels} tầng, nên bộ nhớ là O(n log n).`
      : `Dựng xong. Cây có ${levels} tầng, mỗi tầng chứa nhiều nhất ${N} phần tử (tầng cuối chỉ có ` +
          'các lá sâu nhất), nên bộ nhớ là O(n log n).',
  );

  // Truy vấn đếm số phần tử <= k trên [l, r].
  inQuery = true;
  const query = (v: number): number => {
    const [lo, hi] = SEG[v];
    stack.push(v);
    focus = v;
    ub = -1;
    vars = { v: String(v), lo: String(lo), hi: String(hi), l: String(QL), r: String(QR), k: String(QK), 'đã đếm': String(res) };
    let ret: number;
    if (QR < lo || hi < QL) {
      outside.add(v);
      snap(
        L('if (r < lo || hi < l) return 0;'),
        `Nút ${v} (đoạn ${lo}-${hi}) nằm ngoài [${QL}, ${QR}] nên trả về 0, bỏ qua.`,
      );
      if (!askedOut) {
        askedOut = attachPredict(
          steps,
          `Gọi \`query\` tại nút ${v} (đoạn ${lo}-${hi}) với [l, r] = [${QL}, ${QR}]. Nút này rơi vào trường hợp nào?`,
          KIND[0],
          KIND,
          2,
          (hi < QL ? `hi = ${hi} < l = ${QL}` : `lo = ${lo} > r = ${QR}`) +
            ': đoạn của nút không giao [l, r].',
        );
      }
      ret = 0;
    } else if (QL <= lo && hi <= QR) {
      const arr = t[v];
      let p = 0;
      while (p < arr.length && arr[p] <= QK) p++;
      ub = p;
      taken.add(v);
      res += p;
      vars = { v: String(v), lo: String(lo), hi: String(hi), l: String(QL), r: String(QR), k: String(QK), 'đã đếm': String(res) };
      const kept = arr.slice(0, p);
      snap(
        [L('if (l <= lo && hi <= r)'), L('return upper_bound(T.begin()')],
        `Nút ${v} (đoạn ${lo}-${hi}) nằm trọn trong [${QL}, ${QR}]. t[${v}] = ` +
          `[${arr.join(', ')}] đã sắp nên upper_bound tìm ngay vị trí ${p}: có ${p} phần tử ` +
          `≤ ${QK}${kept.length ? ` (${kept.join(', ')})` : ''}. Tổng đã đếm: ${res}.`,
      );
      if (!askedUb && arr.length >= 4) {
        const lower = arr.filter((x) => x < QK).length;
        askedUb = attachPredict(
          steps,
          `Nút ${v} (đoạn ${lo}-${hi}) nằm trọn trong [${QL}, ${QR}]. Lời gọi trả về ` +
            `\`upper_bound(T.begin(), T.end(), ${QK}) - T.begin()\` bằng mấy?`,
          String(p),
          [String(p + 1), String(arr.length), String(lower === p ? p - 1 : lower)],
          3,
          `t[${v}] = [${arr.join(', ')}]: upper_bound trỏ tới phần tử đầu tiên > ${QK}` +
            `${p < arr.length ? ` (là ${arr[p]}, chỉ số ${p} tính từ 0)` : ' (hết dãy)'}, ` +
            `nên hiệu bằng ${p}, đúng bằng số phần tử ≤ ${QK}.`,
        );
      }
      ret = p;
    } else {
      split.add(v);
      snap(
        L('// cắt dở'),
        `Nút ${v} (đoạn ${lo}-${hi}) cắt dở đoạn [${QL}, ${QR}]. Dãy của nó lẫn phần tử ngoài ` +
          'đoạn nên không tìm kiếm nhị phân, mà gọi xuống hai con.',
      );
      if (!askedSplit && v > 1) {
        askedSplit = attachPredict(
          steps,
          `Gọi \`query\` tại nút ${v} (đoạn ${lo}-${hi}) với [l, r] = [${QL}, ${QR}]. Nút này rơi vào trường hợp nào?`,
          KIND[2],
          KIND,
          0,
          `Đoạn ${lo}-${hi} giao [${QL}, ${QR}] nhưng không nằm trọn trong đó.`,
        );
      }
      const x = query(2 * v);
      const y = query(2 * v + 1);
      ret = x + y;
      focus = v;
      ub = -1;
      vars = { v: String(v), lo: String(lo), hi: String(hi), l: String(QL), r: String(QR), k: String(QK), 'đã đếm': String(res) };
      snap(
        [L('return query(2 * v, lo, m, l, r, k)'), L('+ query(2 * v + 1, m + 1')],
        `Nút ${v} trả về ${x} + ${y} = ${ret}, tổng số phần tử ≤ ${QK} của hai con trong đoạn.`,
      );
    }
    stack.pop();
    return ret;
  };
  let prevBiggest = 0;
  QUERIES.forEach(([l, r, k], qi) => {
    QL = l;
    QR = r;
    QK = k;
    res = 0;
    outside.clear();
    split.clear();
    taken.clear();
    focus = -1;
    ub = -1;
    vars = { l: String(QL), r: String(QR), k: String(QK), 'đã đếm': '0' };
    // Nút lớn nhất nằm trọn trong [l, r] mà cha của nó không nằm trọn (nút sẽ được lấy).
    const inside = (v: number) => QL <= SEG[v][0] && SEG[v][1] <= QR;
    const biggest = Math.max(
      ...IDS.filter((v) => inside(v) && (v === 1 || !inside(v >> 1))).map((v) => SEG[v][1] - SEG[v][0] + 1),
    );
    snap(
      L('int query(int v, int lo, int hi,'),
      qi === 0
        ? `Truy vấn: a[${QL}..${QR}] có bao nhiêu phần tử ≤ ${QK}? Chỉ tìm kiếm nhị phân ` +
            'trên nút nằm trọn trong đoạn.'
        : `Truy vấn thứ hai: a[${QL}..${QR}] có bao nhiêu phần tử ≤ ${QK}?` +
            (biggest <= 1
              ? ' Đoạn này chỉ ghép được từ các lá, mỗi lá một lần tìm.'
              : biggest > prevBiggest
                ? ` Lần này có một nút giữ tới ${biggest} phần tử mà chỉ cần một lần tìm kiếm nhị phân.`
                : ` Vẫn có nút giữ tới ${biggest} phần tử mà chỉ cần một lần tìm kiếm nhị phân.`),
    );
    prevBiggest = biggest;
    const ans = query(1);
    focus = -1;
    ub = -1;
    const part = A.slice(QL, QR + 1);
    const brute = part.filter((x) => x <= QK).length;
    vars = { l: String(QL), r: String(QR), k: String(QK), 'đã đếm': String(ans) };
    snap(
      L(qi === 0 ? '// query(1, 1, 8, 2, 7, 3);' : '// query(1, 1, 8, 1, 6, 4);'),
      `Đáp án ${ans}, dùng ${taken.size} nút nằm trọn. Đếm trực tiếp a[${QL}..${QR}] = ` +
        `[${part.join(', ')}] cũng được ${brute} phần tử ≤ ${QK}.`,
    );
  });
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'merge-sort-tree',
  title: 'Cây sắp xếp trộn: đếm phần tử ≤ k',
  code,
  graph,
  graphFor: (input) => shapeOf(dataOf(input).a.length).graph,
  input,
  codeFor,
  legend: [
    { kind: 'node', state: 'active', label: 'Nút đang xét' },
    { kind: 'node', state: 'frontier', label: 'Lời gọi đang mở' },
    { kind: 'node', state: 'visited', label: 'Hai con vừa trộn hoặc nút cắt dở' },
    { kind: 'node', state: 'highlight', label: 'Nút nằm trọn, đã cộng' },
    { kind: 'node', state: 'muted', label: 'Chưa dựng hoặc nằm ngoài đoạn' },
    { kind: 'edge', state: 'tree', label: 'Đường đệ quy hiện tại' },
    { kind: 'edge', state: 'rejected', label: 'Nhánh bị bỏ qua' },
  ],
  buildTrace,
};

export default viz;
