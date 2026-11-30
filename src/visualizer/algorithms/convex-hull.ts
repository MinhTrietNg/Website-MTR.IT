import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  StructureItem,
  TraceStep,
  VizEdge,
  VizNode,
} from '../types';

const code = [
  'struct P { long long x, y; };',
  '',
  '// > 0: O -> A -> B quay trái (ngược chiều kim đồng hồ)',
  'long long cross(P o, P a, P b) {',
  '    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);',
  '}',
  '',
  'vector<P> convexHull(vector<P> pts) {',
  '    sort(pts.begin(), pts.end(), [](P a, P b) {',
  '        return a.x < b.x || (a.x == b.x && a.y < b.y);',
  '    });',
  '    int n = pts.size(), k = 0;',
  '    if (n < 3) return pts;',
  '    vector<P> h(2 * n);',
  '    // nửa dưới: duyệt từ trái sang phải',
  '    for (int i = 0; i < n; i++) {',
  '        while (k >= 2 && cross(h[k - 2], h[k - 1], pts[i]) <= 0) k--;',
  '        h[k++] = pts[i]; // thêm vào nửa dưới',
  '    }',
  '    // nửa trên: duyệt từ phải sang trái',
  '    for (int i = n - 2, t = k + 1; i >= 0; i--) {',
  '        while (k >= t && cross(h[k - 2], h[k - 1], pts[i]) <= 0) k--;',
  '        h[k++] = pts[i]; // thêm vào nửa trên',
  '    }',
  '    h.resize(k - 1); // điểm cuối trùng pts[0]',
  '    return h;',
  '}',
  '',
  '// main: convexHull({A, B, ..., L}); // 12 điểm như hình',
].join('\n');

const lines = code.split('\n');
const L = (needle: string): number => {
  const k = lines.findIndex((l) => l.includes(needle));
  if (k < 0) throw new Error(needle);
  return k + 1;
};

interface Pt {
  x: number;
  y: number;
}

// 12 điểm, đã sắp theo (x, y); nhãn A..L theo đúng thứ tự sau khi sort.
const PTS: Pt[] = [
  [0, 5], [0, 8], [2, 10], [3, 7], [5, 6], [6, 10],
  [7, 4], [8, 1], [8, 7], [13, 4], [14, 0], [14, 9],
].map(([x, y]) => ({ x, y }));
const N = PTS.length;
const NAME = PTS.map((_, i) => String.fromCharCode(65 + i));
const cross = (o: Pt, a: Pt, b: Pt): number =>
  (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
const eid = (a: number, b: number): string =>
  a < b ? `${NAME[a]}-${NAME[b]}` : `${NAME[b]}-${NAME[a]}`;
const fmt = (i: number): string => `${NAME[i]}(${PTS[i].x}, ${PTS[i].y})`;

// Mọi cạnh ứng viên mà monotone chain từng xét (khai báo sẵn, ban đầu muted).
function collectEdges(): VizEdge[] {
  const seen = new Map<string, VizEdge>();
  const add = (a: number, b: number) => {
    const id = eid(a, b);
    if (!seen.has(id)) {
      seen.set(id, { id, from: NAME[Math.min(a, b)], to: NAME[Math.max(a, b)] });
    }
  };
  const h: number[] = [];
  const pass = (order: number[], lim: number) => {
    for (const i of order) {
      while (h.length >= lim) {
        add(h[h.length - 1], i);
        if (cross(PTS[h[h.length - 2]], PTS[h[h.length - 1]], PTS[i]) <= 0) h.pop();
        else break;
      }
      if (h.length >= 1) add(h[h.length - 1], i);
      h.push(i);
    }
  };
  pass(Array.from({ length: N }, (_, i) => i), 2);
  pass(Array.from({ length: N - 1 }, (_, i) => N - 2 - i), h.length + 1);
  return [...seen.values()];
}

const EDGES = collectEdges();
const NODES: VizNode[] = PTS.map((p, i) => ({
  id: NAME[i],
  x: Math.round((6 + p.x * 6.2) * 10) / 10,
  y: Math.round((64 - p.y * 5.8) * 10) / 10,
}));

/**
 * Gắn câu "đoán bước kế" vào bước vừa chụp (bước cuối của `steps`). Đáp án
 * đúng được chèn ở vị trí `pos` giữa các lựa chọn nhiễu đã lọc trùng. Bỏ qua
 * nếu đây là bước đầu, bước liền trước đã có câu hỏi, hoặc còn dưới 2 lựa chọn.
 */
function attachPredict(
  steps: TraceStep[],
  prompt: string,
  correct: string,
  wrong: string[],
  pos: number,
  explain?: string,
): void {
  const k = steps.length - 1;
  if (k <= 0 || steps[k - 1].predict) return;
  const choices = wrong
    .filter((w, i) => w !== correct && wrong.indexOf(w) === i)
    .slice(0, 3);
  choices.splice(Math.min(pos, choices.length), 0, correct);
  if (choices.length < 2) return;
  steps[k].predict = { prompt, choices, answer: choices.indexOf(correct), explain };
}

function buildTrace(): TraceStep[] {
  const steps: TraceStep[] = [];
  // Đếm sự kiện để chọn điểm dừng "đoán bước kế".
  let popTotal = 0;
  let askedCross = false;
  let askedUpper = false;
  const h: number[] = [];
  const processed = new Set<number>();
  let extraNode: Record<string, NodeState> = {};
  let extraEdge: Record<string, EdgeState> = {};
  let stackState: Record<number, StructureItem['state']> = {};
  let vars: Record<string, string> = {};
  let final = false;

  const snap = (line: number, description: string) => {
    const nodes: Record<string, NodeState> = {};
    const inChain = new Set(h);
    for (let i = 0; i < N; i++) {
      let st: NodeState = 'default';
      if (processed.has(i)) st = 'visited';
      if (inChain.has(i)) st = final ? 'highlight' : 'frontier';
      nodes[NAME[i]] = st;
    }
    Object.assign(nodes, extraNode);
    const edges: Record<string, EdgeState> = {};
    for (const e of EDGES) edges[e.id] = 'muted';
    for (let k = 0; k + 1 < h.length; k++) {
      edges[eid(h[k], h[k + 1])] = final ? 'highlight' : 'tree';
    }
    if (final && h.length > 1) edges[eid(h[h.length - 1], h[0])] = 'highlight';
    Object.assign(edges, extraEdge);
    const badges: Record<string, string> = {};
    for (let i = 0; i < N; i++) badges[NAME[i]] = `(${PTS[i].x},${PTS[i].y})`;
    steps.push({
      line,
      description,
      nodes,
      edges,
      badges,
      structures: [
        {
          kind: 'stack',
          title: 'h[0..k-1] (chuỗi đang dựng)',
          items: h.map((v, k) => ({ label: NAME[v], state: stackState[k] ?? 'default' })),
        },
      ],
      variables: { ...vars },
    });
  };

  vars = { n: String(N) };
  snap(
    L('sort(pts.begin(), pts.end()'),
    `Sắp 12 điểm theo x tăng dần, cùng x thì theo y tăng dần: ${NAME.join(', ')}. ` +
      `Ví dụ A(0, 5) đứng trước B(0, 8). A là điểm trái nhất và L là điểm phải nhất, nên cả hai luôn thuộc bao lồi.`,
  );
  vars = { n: String(N), k: '0' };
  snap(
    L('vector<P> h(2 * n);'),
    'h là ngăn xếp chứa chuỗi đang dựng, k là số phần tử của h. Dựng nửa dưới từ A sang L, ' +
      'rồi nửa trên từ L về A. Đi dọc chuỗi, ba điểm liên tiếp bất kỳ phải luôn quay trái.',
  );

  // Một lượt duyệt: lim = 2 cho nửa dưới, t = k + 1 cho nửa trên.
  const pass = (order: number[], lim: number, upper: boolean) => {
    const pushLine = L(upper ? '// thêm vào nửa trên' : '// thêm vào nửa dưới');
    const whileLine = L(upper ? 'while (k >= t' : 'while (k >= 2');
    for (const i of order) {
      let okCross: number | null = null;
      let popsThisI = 0;
      let lastCross = 0;
      while (h.length >= lim) {
        const a = h[h.length - 2];
        const b = h[h.length - 1];
        const c = cross(PTS[a], PTS[b], PTS[i]);
        if (c > 0) {
          okCross = c;
          break;
        }
        extraNode = { [NAME[i]]: 'active', [NAME[b]]: 'muted' };
        extraEdge = { [eid(a, b)]: 'rejected', [eid(b, i)]: 'rejected' };
        stackState = { [h.length - 1]: 'removed' };
        vars = { i: NAME[i], k: String(h.length), cross: String(c) };
        snap(
          whileLine,
          `cross(${NAME[a]}, ${NAME[b]}, ${NAME[i]}) = ${c}` +
            `${c === 0 ? ', ba điểm thẳng hàng' : ' < 0, quay phải'}: ` +
            `${NAME[b]} nằm ${c === 0 ? 'ngay trên' : upper ? 'phía dưới' : 'phía trên'} đường thẳng ` +
            `${NAME[a]}${NAME[i]} nên không thể là đỉnh của ${upper ? 'nửa trên' : 'nửa dưới'}. ` +
            `Bật ${NAME[b]} khỏi h (k--).`,
        );
        popTotal++;
        popsThisI++;
        const tail = `${NAME[a]}, ${NAME[b]}`;
        if (popTotal === 1) {
          attachPredict(
            steps,
            `Xét điểm ${NAME[i]}; hai đỉnh cuối của h là ${tail}. Bước kế tiếp là gì?`,
            `Bật ${NAME[b]} khỏi h`,
            [`Thêm ${NAME[i]}, giữ ${NAME[b]}`, `Bật ${NAME[a]} khỏi h`],
            0,
            `cross(${NAME[a]}, ${NAME[b]}, ${NAME[i]}) = ${c} ≤ 0 (quay phải) nên ${NAME[b]} ` +
              `không thể là đỉnh của ${upper ? 'nửa trên' : 'nửa dưới'}.`,
          );
        } else if (popsThisI === 2 && !askedCross) {
          askedCross = true;
          const ao = { x: PTS[b].x - PTS[a].x, y: PTS[b].y - PTS[a].y };
          const bo = { x: PTS[i].x - PTS[a].x, y: PTS[i].y - PTS[a].y };
          attachPredict(
            steps,
            `Vòng \`while\` tính tiếp \`cross(${NAME[a]}, ${NAME[b]}, ${NAME[i]})\`. Giá trị bằng mấy?`,
            String(c),
            [String(-c), String(lastCross), String(ao.x * bo.y + ao.y * bo.x)],
            3,
            `(${ao.x})·(${bo.y}) − (${ao.y})·(${bo.x}) = ${c}` +
              `${c <= 0 ? ' ≤ 0 nên bật tiếp ' + NAME[b] : ' > 0 nên dừng bật'}.`,
          );
        } else if (upper && !askedUpper) {
          askedUpper = true;
          attachPredict(
            steps,
            `Nửa trên, xét điểm ${NAME[i]}; hai đỉnh cuối của h là ${tail}. Điểm nào bị loại khỏi h ở bước kế?`,
            NAME[b],
            [NAME[a], NAME[i], `Không điểm nào: thêm ${NAME[i]}`],
            1,
            `cross(${NAME[a]}, ${NAME[b]}, ${NAME[i]}) = ${c} ≤ 0: ${NAME[b]} nằm dưới đường ` +
              `${NAME[a]}${NAME[i]}, nên bị bật dù vừa được thêm.`,
          );
        }
        lastCross = c;
        h.pop();
        processed.add(b);
      }
      const prev = h.length > 0 ? h[h.length - 1] : -1;
      h.push(i);
      processed.add(i);
      extraNode = { [NAME[i]]: 'active' };
      extraEdge = prev >= 0 ? { [eid(prev, i)]: 'active' } : {};
      stackState = { [h.length - 1]: 'new' };
      vars = { i: NAME[i], k: String(h.length) };
      if (okCross !== null) vars.cross = String(okCross);
      let why: string;
      if (prev < 0) why = `Chuỗi rỗng: thêm điểm đầu tiên ${fmt(i)}.`;
      else if (okCross !== null) {
        const a = h[h.length - 3];
        why =
          `cross(${NAME[a]}, ${NAME[prev]}, ${NAME[i]}) = ${okCross} > 0: đi ${NAME[a]} → ${NAME[prev]} → ` +
          `${NAME[i]} là quay trái, nên giữ ${NAME[prev]} và thêm ${fmt(i)} (k = ${h.length}).`;
      } else if (upper) {
        why =
          `k < t nên không được bật thêm, vì h chỉ còn các điểm của nửa dưới. Thêm ${fmt(i)}, ` +
          `nối ${NAME[prev]}${NAME[i]} (k = ${h.length}).`;
      } else {
        why =
          `h mới có 1 điểm (${NAME[prev]}), chưa đủ ba điểm để xét hướng quay. ` +
          `Thêm ${fmt(i)} (k = ${h.length}).`;
      }
      snap(pushLine, why);
    }
  };

  pass(Array.from({ length: N }, (_, i) => i), 2, false);
  const lowerCount = h.length;
  const t = lowerCount + 1;
  extraNode = {};
  extraEdge = {};
  stackState = {};
  vars = { k: String(lowerCount), t: String(t) };
  snap(
    L('for (int i = n - 2, t = k + 1;'),
    `Nửa dưới xong: ${h.map((v) => NAME[v]).join(' → ')} (k = ${lowerCount}). Nửa trên đi từ ` +
      `${NAME[N - 2]} về A, với t = k + 1 = ${t}. Chỉ bật điểm khi k ≥ t, để không phá nửa dưới đã chốt.`,
  );
  pass(Array.from({ length: N - 1 }, (_, i) => N - 2 - i), t, true);

  // h.resize(k - 1): bỏ bản sao của A ở cuối.
  extraNode = {};
  extraEdge = {};
  stackState = { [h.length - 1]: 'removed' };
  vars = { k: String(h.length) };
  snap(
    L('h.resize(k - 1);'),
    `Điểm thêm sau cùng là A, trùng với điểm đầu h[0], nên bỏ nó đi: bao lồi có k - 1 = ${h.length - 1} đỉnh.`,
  );
  // Câu hỏi khác kiểu "bật hay thêm": vì sao lệnh resize dùng k - 1.
  attachPredict(
    steps,
    `Nửa trên vừa thêm lại ${NAME[h[h.length - 1]]} (k = ${h.length}). ` +
      'Lệnh `h.resize(k - 1)` bỏ phần tử nào của h?',
    `Bản sao ${NAME[h[0]]} ở cuối, h[${h.length - 1}]`,
    [
      `${NAME[h[0]]} ở đầu, h[0]`,
      `${NAME[N - 1]}, điểm phải nhất`,
      'Không bỏ gì, chỉ đổi kích thước',
    ],
    1,
    `Vòng nửa trên chạy tới i = 0 nên thêm lại ${NAME[h[0]]}, trùng h[0]. ` +
      'Bỏ phần tử cuối để mỗi đỉnh bao lồi chỉ xuất hiện một lần.',
  );
  h.pop();
  stackState = {};
  final = true;
  const inner = Array.from({ length: N }, (_, i) => i).filter((i) => !h.includes(i));
  let area2 = 0;
  for (let k = 0; k < h.length; k++) {
    const p = PTS[h[k]];
    const q = PTS[h[(k + 1) % h.length]];
    area2 += p.x * q.y - p.y * q.x;
  }
  vars = { k: String(h.length) };
  snap(
    L('return h;'),
    `Bao lồi theo chiều ngược kim đồng hồ: ${h.map((v) => NAME[v]).join(' → ')} (${h.length} đỉnh). ` +
      `Các điểm ${inner.map((v) => NAME[v]).join(', ')} nằm bên trong. Diện tích tính bằng công thức ` +
      `shoelace là ${area2}/2 = ${String(area2 / 2).replace('.', ',')}. Độ phức tạp O(n log n) do bước ` +
      'sắp xếp; mỗi điểm vào và ra khỏi h tối đa hai lần.',
  );
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'convex-hull',
  title: 'Bao lồi (monotone chain)',
  code,
  graph: { directed: false, nodes: NODES, edges: EDGES },
  legend: [
    { kind: 'node', state: 'active', label: 'Điểm pts[i] đang xét' },
    { kind: 'node', state: 'frontier', label: 'Đang nằm trong chuỗi h' },
    { kind: 'node', state: 'muted', label: 'Điểm vừa bị bật khỏi h' },
    { kind: 'node', state: 'visited', label: 'Đã duyệt, không thuộc chuỗi' },
    { kind: 'node', state: 'highlight', label: 'Đỉnh của bao lồi' },
    { kind: 'edge', state: 'tree', label: 'Cạnh của chuỗi đang dựng' },
    { kind: 'edge', state: 'active', label: 'Cạnh vừa thêm' },
    { kind: 'edge', state: 'rejected', label: 'Cạnh bị loại khi bật điểm' },
    { kind: 'edge', state: 'muted', label: 'Cạnh ứng viên chưa dùng' },
  ],
  buildTrace,
};

export default viz;
