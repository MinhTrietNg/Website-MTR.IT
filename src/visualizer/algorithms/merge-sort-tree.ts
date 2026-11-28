import type {
  AlgorithmVisualization,
  BoardCell,
  BoardRow,
  EdgeState,
  NodeState,
  TraceStep,
  VizEdge,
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

const N = 8;
/** a[1..8] theo đúng ví dụ của bài học; a[0] không dùng. */
const A = [0, 5, 2, 6, 1, 4, 3, 2, 7];
/** Hai truy vấn (l, r, k); truy vấn đầu là ví dụ chạy tay trong bài học. */
const QUERIES: [number, number, number][] = [
  [2, 7, 3],
  [1, 6, 4],
];

// Đoạn [lo, hi] của từng nút, theo đúng cách chia của build.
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

// Lá cách đều trên x 6..94, nút trong nằm giữa đoạn của nó.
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

function buildTrace(): TraceStep[] {
  const steps: TraceStep[] = [];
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
          : 'Dãy a[1..8] và dãy đã sắp của nút đang xét',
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
    }
    stack.pop();
  };
  // Lá được tính trước để cảnh rút gọn: một bước cho cả tám lá.
  for (const v of IDS) if (SEG[v][0] === SEG[v][1]) t[v] = [A[SEG[v][0]]];
  focus = -1;
  snap(
    L('if (lo == hi) { t[v] = {a[lo]}; return; }'),
    'Tám lá, mỗi lá giữ đúng một phần tử a[lo]. Dãy một phần tử luôn đã sắp.',
  );
  for (const v of IDS) if (SEG[v][0] !== SEG[v][1]) delete t[v];
  build(1);
  focus = -1;
  vars = {};
  snap(
    L('void build(int v, int lo, int hi)'),
    'Dựng xong. Mỗi tầng chứa đúng 8 phần tử, cây có 4 tầng, nên bộ nhớ là O(n log n).',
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
      ret = p;
    } else {
      split.add(v);
      snap(
        L('// cắt dở'),
        `Nút ${v} (đoạn ${lo}-${hi}) cắt dở đoạn [${QL}, ${QR}]. Dãy của nó lẫn phần tử ngoài ` +
          'đoạn nên không tìm kiếm nhị phân, mà gọi xuống hai con.',
      );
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
    snap(
      L('int query(int v, int lo, int hi,'),
      qi === 0
        ? `Truy vấn: a[${QL}..${QR}] có bao nhiêu phần tử ≤ ${QK}? Chỉ tìm kiếm nhị phân ` +
            'trên nút nằm trọn trong đoạn.'
        : `Truy vấn thứ hai: a[${QL}..${QR}] có bao nhiêu phần tử ≤ ${QK}? Lần này có một ` +
            'nút giữ tới 4 phần tử mà chỉ cần một lần tìm kiếm nhị phân.',
    );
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
  graph: { directed: false, nodes, edges },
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
