import type {
  AlgorithmVisualization,
  EdgeState,
  NodeState,
  StructureItem,
  TraceStep,
  VizEdge,
  VizGraph,
  VizInputIssue,
  VizInputValues,
  VizIntTuplesField,
  VizNode,
} from '../types';
import { inputTuples, toTuples } from '../customInput';
import { layoutQuality } from '../algorithms-shared/layout';
import { VIZ_LIMITS } from '../constants';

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

// 12 điểm mẫu, đã sắp theo (x, y); nhãn A..L theo đúng thứ tự sau khi sort.
const SAMPLE: number[][] = [
  [0, 5], [0, 8], [2, 10], [3, 7], [5, 6], [6, 10],
  [7, 4], [8, 1], [8, 7], [13, 4], [14, 0], [14, 9],
];
const X_MAX = 14;
const Y_MAX = 10;
const PTS_MAX = 12;

const crossOf = (o: Pt, a: Pt, b: Pt): number =>
  (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** Toạ độ trên hình (viewBox 0..100 x 0..70) của điểm (x, y). */
const toNode = (p: Pt, id: string): VizNode => ({
  id,
  x: Math.round((6 + p.x * 6.2) * 10) / 10,
  y: Math.round((64 - p.y * 5.8) * 10) / 10,
});

/** Các mốc của monotone chain, theo đúng thứ tự code chạy. */
interface ChainHooks {
  /** Sắp bật b khỏi h vì cross(a, b, i) = c ≤ 0 (h vẫn còn b). */
  pop?: (a: number, b: number, i: number, c: number, upper: boolean) => void;
  /** Vừa thêm i vào h; prev là đỉnh trước đó (-1 khi h rỗng), okCross là cross > 0 nếu có. */
  push?: (prev: number, i: number, okCross: number | null, upper: boolean) => void;
  /** Nửa dưới xong, có `lowerCount` điểm trong h. */
  mid?: (lowerCount: number) => void;
}

/**
 * Chạy monotone chain trên các điểm đã sắp, gọi `hooks` ở từng mốc và trả về h
 * trước lệnh resize. Cả tập cạnh của cảnh lẫn trace đều đi qua hàm này, nên hai
 * bên luôn xét cùng các đoạn.
 */
function monotoneChain(PTS: readonly Pt[], h: number[], hooks: ChainHooks): number[] {
  const N = PTS.length;
  const pass = (order: number[], lim: number, upper: boolean) => {
    for (const i of order) {
      let okCross: number | null = null;
      while (h.length >= lim) {
        const a = h[h.length - 2];
        const b = h[h.length - 1];
        const c = crossOf(PTS[a], PTS[b], PTS[i]);
        if (c > 0) {
          okCross = c;
          break;
        }
        hooks.pop?.(a, b, i, c, upper);
        h.pop();
      }
      const prev = h.length > 0 ? h[h.length - 1] : -1;
      h.push(i);
      hooks.push?.(prev, i, okCross, upper);
    }
  };
  pass(Array.from({ length: N }, (_, i) => i), 2, false);
  const lowerCount = h.length;
  hooks.mid?.(lowerCount);
  pass(Array.from({ length: N - 1 }, (_, i) => N - 2 - i), lowerCount + 1, true);
  return h;
}

/** Tập điểm đã sắp theo (x, y), cùng nhãn A, B, C... theo thứ tự đó. */
interface Hull {
  PTS: Pt[];
  N: number;
  NAME: string[];
  EDGES: VizEdge[];
  NODES: VizNode[];
  /** "A(0, 5)". */
  fmt: (i: number) => string;
  /**
   * Id các cạnh vẽ đoạn a–b: tách tại mọi điểm nằm đúng trên đoạn, để không
   * cạnh nào đi xuyên qua một chấm tròn (cùng đường thẳng nên nhìn vẫn là một đoạn).
   */
  pieces: (a: number, b: number) => string[];
}

function hullOf(rows: readonly (readonly number[])[]): Hull {
  const PTS = rows
    .map(([x, y]) => ({ x, y }))
    .sort((a, b) => a.x - b.x || a.y - b.y);
  const N = PTS.length;
  const NAME = PTS.map((_, i) => String.fromCharCode(65 + i));
  const eid = (a: number, b: number): string =>
    a < b ? `${NAME[a]}-${NAME[b]}` : `${NAME[b]}-${NAME[a]}`;
  const fmt = (i: number): string => `${NAME[i]}(${PTS[i].x}, ${PTS[i].y})`;
  // Điểm sắp theo (x, y) nên điểm nằm giữa a và b trên đoạn có chỉ số nằm giữa.
  const split = (a: number, b: number): number[] => {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const chain = [lo];
    for (let c = lo + 1; c < hi; c++) {
      if (crossOf(PTS[lo], PTS[hi], PTS[c]) === 0) chain.push(c);
    }
    chain.push(hi);
    return chain;
  };
  const pieces = (a: number, b: number): string[] => {
    const chain = split(a, b);
    return chain.slice(1).map((c, k) => eid(chain[k], c));
  };
  // Mọi đoạn mà monotone chain từng xét (khai báo sẵn, ban đầu muted).
  const seen = new Map<string, VizEdge>();
  const add = (a: number, b: number) => {
    const chain = split(a, b);
    for (let k = 0; k + 1 < chain.length; k++) {
      const id = eid(chain[k], chain[k + 1]);
      if (!seen.has(id)) seen.set(id, { id, from: NAME[chain[k]], to: NAME[chain[k + 1]] });
    }
  };
  monotoneChain(PTS, [], {
    pop: (_a, b, i) => add(b, i),
    push: (prev, i) => {
      if (prev >= 0) add(prev, i);
    },
  });
  const NODES = PTS.map((p, i) => toNode(p, NAME[i]));
  return { PTS, N, NAME, EDGES: [...seen.values()], NODES, fmt, pieces };
}

const SAMPLE_HULL = hullOf(SAMPLE);

const pointsField: VizIntTuplesField = {
  id: 'pts',
  label: 'Các điểm (x y)',
  kind: 'int-tuples',
  size: 2,
  noun: 'điểm',
  default: SAMPLE,
  min: 0,
  max: Y_MAX,
  parts: [
    { name: 'x', min: 0, max: X_MAX, rangeWhy: 'vì khung hình chỉ rộng 15 ô lưới' },
    { name: 'y', min: 0, max: Y_MAX, rangeWhy: 'vì khung hình chỉ cao 11 ô lưới' },
  ],
  minLength: 3,
  maxLength: PTS_MAX,
  lengthWhy:
    'vì cần ít nhất 3 điểm mới có bao lồi là một đa giác, còn nhiều hơn 12 điểm thì ' +
    'hình quá chật ở màn hình nhỏ',
  hint:
    'Mỗi dòng một điểm "x y" (không gõ dấu ngoặc), x từ 0 đến 14, y từ 0 đến 10, ' +
    '3 đến 12 điểm. Hai điểm lệch nhau ít nhất 2 ô theo x hoặc theo y; đoạn nối hai ' +
    'điểm không được đi sát một điểm thứ ba (nằm đúng trên đoạn thì được). ' +
    'Nên bắt đầu với 4 đến 6 điểm.',
};

const ordinal = (k: number): string => (k === 1 ? 'đầu tiên' : `thứ ${k}`);
const show = (p: readonly number[]): string => `(${p[0]}, ${p[1]})`;

/** Câu "Còn n chỗ khác: x, y..." cho các vi phạm sau vi phạm đầu tiên (nêu tối đa 3). */
function moreText(rest: readonly string[], noun: string): string {
  if (rest.length === 0) return '';
  const shown = rest.slice(0, 3).join('; ');
  return ` Còn ${rest.length} ${noun} khác: ${shown}${rest.length > 3 ? '; ...' : ''}.`;
}

/**
 * Ràng buộc giữa các điểm: không trùng, không quá sát (hai đỉnh đè nhau trên
 * hình), không thẳng hàng hết, và không có đoạn nào thuật toán xét đi sát một
 * điểm khác mà không chạm (đoạn đó sẽ che điểm, học sinh không nhìn ra). Điểm
 * nằm đúng trên đoạn thì được: cảnh vẽ đoạn thành các khúc nối qua điểm đó.
 */
function pointIssues(v: Partial<VizInputValues>): VizInputIssue[] {
  const rows = toTuples(v.pts, 2);
  if (rows.length < 3) return [];
  const issue = (message: string): VizInputIssue[] => [{ field: 'pts', message }];
  const same: string[] = [];
  const near: string[] = [];
  for (let j = 1; j < rows.length; j++) {
    for (let i = 0; i < j; i++) {
      const dx = Math.abs(rows[i][0] - rows[j][0]);
      const dy = Math.abs(rows[i][1] - rows[j][1]);
      if (dx === 0 && dy === 0) {
        same.push(`điểm ${ordinal(j + 1)} ${show(rows[j])} trùng với điểm ${ordinal(i + 1)}`);
      } else if (dx < 2 && dy < 2) {
        near.push(`điểm ${ordinal(j + 1)} ${show(rows[j])} và điểm ${ordinal(i + 1)} ${show(rows[i])}`);
      }
    }
  }
  if (same.length > 0) {
    const first = same[0];
    return issue(
      `${first[0].toUpperCase()}${first.slice(1)}. Mỗi điểm chỉ nhập một lần, vì hai ` +
        'điểm trùng nhau vẽ thành một chấm và phép so sánh khi sắp xếp không tách được ' +
        `chúng.${moreText(same.slice(1), 'chỗ trùng')}`,
    );
  }
  if (near.length > 0) {
    const first = near[0];
    return issue(
      `${first[0].toUpperCase()}${first.slice(1)} quá sát nhau. Hai điểm phải lệch nhau ` +
        'ít nhất 2 ô theo x hoặc theo y, vì sát hơn thì hai chấm tròn đè lên nhau trên ' +
        `hình.${moreText(near.slice(1), 'cặp quá sát')}`,
    );
  }
  const [o, a] = rows;
  const P = (r: readonly number[]): Pt => ({ x: r[0], y: r[1] });
  if (rows.every((r) => crossOf(P(o), P(a), P(r)) === 0)) {
    return issue(
      `Cả ${rows.length} điểm đều nằm trên một đường thẳng. Khi đó bao lồi chỉ là ` +
        'một đoạn thẳng, không bao quanh được miền nào; em thêm một điểm lệch khỏi ' +
        'đường thẳng đó.',
    );
  }
  // Đo bằng chính bộ kiểm bố cục của cảnh, từng khúc với từng điểm.
  const g = hullOf(rows);
  const at = new Map(g.NODES.map((n, i) => [n.id, i]));
  const hits: string[] = [];
  for (const e of g.EDGES) {
    const a1 = at.get(e.from) as number;
    const b1 = at.get(e.to) as number;
    for (let c = 0; c < g.N; c++) {
      if (c === a1 || c === b1) continue;
      const q = layoutQuality([g.NODES[a1], g.NODES[b1], g.NODES[c]], [e]);
      if (q.edgeThroughNode === 0) continue;
      const [pa, pb, pc] = [g.PTS[a1], g.PTS[b1], g.PTS[c]];
      hits.push(`đoạn (${pa.x}, ${pa.y})–(${pb.x}, ${pb.y}) sát điểm (${pc.x}, ${pc.y})`);
    }
  }
  if (hits.length > 0) {
    return issue(
      `Thuật toán sẽ xét ${hits[0]} mà không đi qua đúng điểm đó. Trên hình đoạn sẽ che ` +
        'điểm này nên em khó theo dõi; em dời một trong ba điểm đi một ô (hoặc đặt điểm ' +
        `nằm đúng trên đoạn).${moreText(hits.slice(1), 'chỗ')}`,
    );
  }
  return [];
}

const hullFor = (input?: VizInputValues): Hull =>
  input ? hullOf(inputTuples(input, 'pts', 2, SAMPLE)) : SAMPLE_HULL;

function graphFor(input: VizInputValues): VizGraph {
  const g = hullFor(input);
  return { directed: false, nodes: g.NODES, edges: g.EDGES };
}

/** Liệt kê tên điểm cho dòng main: "A, B, C" hoặc "A, B, ..., L". */
const nameList = (NAME: readonly string[]): string =>
  NAME.length <= 4 ? NAME.join(', ') : `A, B, ..., ${NAME[NAME.length - 1]}`;

function codeFor(input: VizInputValues): string {
  const { NAME, N } = hullFor(input);
  return code.replace(
    '// main: convexHull({A, B, ..., L}); // 12 điểm như hình',
    `// main: convexHull({${nameList(NAME)}}); // ${N} điểm như hình`,
  );
}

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

function buildTrace(input?: VizInputValues): TraceStep[] {
  const { PTS, N, NAME, EDGES, fmt, pieces } = hullFor(input);
  /** Tô mọi khúc của đoạn a–b. */
  const paint = (into: Record<string, EdgeState>, a: number, b: number, st: EdgeState) => {
    for (const id of pieces(a, b)) into[id] = st;
  };
  const last = NAME[N - 1];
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
      paint(edges, h[k], h[k + 1], final ? 'highlight' : 'tree');
    }
    if (final && h.length > 1) paint(edges, h[h.length - 1], h[0], 'highlight');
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

  // Ví dụ cho luật "cùng x thì theo y": cặp liền nhau đầu tiên có cùng x, nếu có.
  const same = PTS.findIndex((p, i) => i + 1 < N && PTS[i + 1].x === p.x);
  const example =
    same >= 0
      ? `Ví dụ ${fmt(same)} đứng trước ${fmt(same + 1)}.`
      : `Ví dụ ${fmt(0)} đứng trước ${fmt(1)} vì có x nhỏ hơn.`;
  vars = { n: String(N) };
  snap(
    L('sort(pts.begin(), pts.end()'),
    `Sắp ${N} điểm theo x tăng dần, cùng x thì theo y tăng dần: ${NAME.join(', ')}. ` +
      `${example} A là điểm trái nhất và ${last} là điểm phải nhất, nên cả hai luôn thuộc bao lồi.`,
  );
  vars = { n: String(N), k: '0' };
  snap(
    L('vector<P> h(2 * n);'),
    `h là ngăn xếp chứa chuỗi đang dựng, k là số phần tử của h. Dựng nửa dưới từ A sang ${last}, ` +
      `rồi nửa trên từ ${last} về A. Đi dọc chuỗi, ba điểm liên tiếp bất kỳ phải luôn quay trái.`,
  );

  // Số lần bật và cross gần nhất của điểm i đang xét (đặt lại sau mỗi lần thêm).
  let popsThisI = 0;
  let lastCross = 0;
  /** Dòng code của lệnh thêm và vòng while ở mỗi nửa. */
  const lines2 = (upper: boolean) => ({
    pushLine: L(upper ? '// thêm vào nửa trên' : '// thêm vào nửa dưới'),
    whileLine: L(upper ? 'while (k >= t' : 'while (k >= 2'),
  });
  // Bật b khỏi h (monotone chain gọi trước khi pop, nên h vẫn còn b).
  const onPop = (a: number, b: number, i: number, c: number, upper: boolean) => {
    const half = upper ? 'nửa trên' : 'nửa dưới';
    extraNode = { [NAME[i]]: 'active', [NAME[b]]: 'muted' };
    extraEdge = {};
    paint(extraEdge, a, b, 'rejected');
    paint(extraEdge, b, i, 'rejected');
    stackState = { [h.length - 1]: 'removed' };
    vars = { i: NAME[i], k: String(h.length), cross: String(c) };
    snap(
      lines2(upper).whileLine,
      `cross(${NAME[a]}, ${NAME[b]}, ${NAME[i]}) = ${c}` +
        `${c === 0 ? ', ba điểm thẳng hàng' : ' < 0, quay phải'}: ` +
        `${NAME[b]} nằm ${c === 0 ? 'ngay trên' : upper ? 'phía dưới' : 'phía trên'} đường thẳng ` +
        `${NAME[a]}${NAME[i]} nên không thể là đỉnh của ${half}. ` +
        `Bật ${NAME[b]} khỏi h (k--).`,
    );
    popTotal++;
    popsThisI++;
    const tail = `${NAME[a]}, ${NAME[b]}`;
    const triple = `cross(${NAME[a]}, ${NAME[b]}, ${NAME[i]}) = ${c}`;
    if (popTotal === 1) {
      attachPredict(
        steps,
        `Xét điểm ${NAME[i]}; hai đỉnh cuối của h là ${tail}. Bước kế tiếp là gì?`,
        `Bật ${NAME[b]} khỏi h`,
        [`Thêm ${NAME[i]}, giữ ${NAME[b]}`, `Bật ${NAME[a]} khỏi h`],
        0,
        c === 0
          ? `${triple} (ba điểm thẳng hàng): ${NAME[b]} nằm ngay trên đoạn ${NAME[a]}${NAME[i]}, ` +
              `mà code dùng <= 0 nên bỏ ${NAME[b]}, không giữ điểm nằm giữa cạnh.`
          : `${triple} ≤ 0 (quay phải) nên ${NAME[b]} không thể là đỉnh của ${half}.`,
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
        c === 0
          ? `${triple}: ${NAME[b]} nằm ngay trên đoạn ${NAME[a]}${NAME[i]}, mà code dùng <= 0 ` +
              'nên vẫn bật dù vừa được thêm.'
          : `${triple} ≤ 0: ${NAME[b]} nằm dưới đường ` +
              `${NAME[a]}${NAME[i]}, nên bị bật dù vừa được thêm.`,
      );
    }
    lastCross = c;
    processed.add(b);
  };

  // Vừa thêm i vào h (h đã có i ở cuối).
  const onPush = (prev: number, i: number, okCross: number | null, upper: boolean) => {
    popsThisI = 0;
    lastCross = 0;
    processed.add(i);
    extraNode = { [NAME[i]]: 'active' };
    extraEdge = {};
    if (prev >= 0) paint(extraEdge, prev, i, 'active');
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
    snap(lines2(upper).pushLine, why);
  };

  // Nửa dưới xong: t = k + 1 cho nửa trên.
  const onMid = (lowerCount: number) => {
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
  };

  monotoneChain(PTS, h, { pop: onPop, push: onPush, mid: onMid });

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
  // Điểm không phải đỉnh: nằm đúng trên một cạnh bao lồi (bị bỏ vì code dùng <= 0)
  // hoặc nằm hẳn bên trong.
  const notHull = Array.from({ length: N }, (_, i) => i).filter((i) => !h.includes(i));
  const onEdge = (c: number): boolean =>
    h.some((u, k) => {
      const ids = pieces(u, h[(k + 1) % h.length]);
      return ids.length > 1 && ids.some((id) => id.split('-').includes(NAME[c]));
    });
  const border = notHull.filter(onEdge);
  const inner = notHull.filter((i) => !onEdge(i));
  let area2 = 0;
  for (let k = 0; k < h.length; k++) {
    const p = PTS[h[k]];
    const q = PTS[h[(k + 1) % h.length]];
    area2 += p.x * q.y - p.y * q.x;
  }
  vars = { k: String(h.length) };
  const names = (ids: number[]): string => ids.map((v) => NAME[v]).join(', ');
  const insideText =
    inner.length === 0
      ? border.length === 0
        ? 'Không có điểm nào nằm bên trong.'
        : ''
      : `${inner.length === 1 ? 'Điểm' : 'Các điểm'} ${names(inner)} nằm bên trong.`;
  const borderText =
    border.length === 0
      ? ''
      : `${names(border)} nằm trên cạnh nhưng không là đỉnh vì code dùng <= 0.`;
  const head =
    `Bao lồi theo chiều ngược kim đồng hồ: ${h.map((v) => NAME[v]).join(' → ')} (${h.length} đỉnh). ` +
    [insideText, borderText].filter(Boolean).join(' ');
  const area = `${head} Diện tích tính bằng công thức shoelace là ${area2}/2 = ${String(area2 / 2).replace('.', ',')}.`;
  // Bao lồi nhiều đỉnh làm lời dẫn dài: khi đó bỏ dần các ý phụ ở cuối.
  const options = [
    `${area} Độ phức tạp O(n log n) do bước sắp xếp; mỗi điểm vào và ra khỏi h tối đa hai lần.`,
    `${area} Độ phức tạp O(n log n) do bước sắp xếp.`,
    area,
  ];
  snap(L('return h;'), options.find((s) => s.length <= VIZ_LIMITS.stepDescMax) ?? options[2]);
  return steps;
}

const viz: AlgorithmVisualization = {
  id: 'convex-hull',
  title: 'Bao lồi (monotone chain)',
  code,
  codeFor,
  graph: { directed: false, nodes: SAMPLE_HULL.NODES, edges: SAMPLE_HULL.EDGES },
  graphFor,
  input: { fields: [pointsField], check: pointIssues },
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
