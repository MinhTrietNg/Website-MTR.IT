/**
 * Bố cục tự động cho cảnh đồ thị: tính toạ độ đỉnh từ danh sách đỉnh và cạnh.
 *
 * Dùng khi đồ thị không viết tay được toạ độ, ví dụ đồ thị học sinh tự nhập ở
 * "Dữ liệu của em". Mọi hàm đều thuần và tất định: cùng đầu vào thì cho đúng
 * cùng toạ độ, không dùng số ngẫu nhiên, không phụ thuộc DOM.
 *
 * CÁCH DÙNG TRONG MỘT FILE MÔ PHỎNG
 * ---------------------------------
 * 1. Dựng đồ thị chưa có toạ độ từ dữ liệu nhập (đỉnh 1..n, mỗi bộ là một cạnh):
 *
 *        const g = graphFromEdges(n, tuples, { directed: false, weighted: true });
 *
 *    `buildTrace(input)` chỉ cần các id nên dùng thẳng `g` này (không tốn công
 *    tính bố cục).
 *
 * 2. Khai `graphFor` trong `AlgorithmVisualization` để player vẽ đồ thị của em:
 *
 *        graphFor: (input) => layoutGraph(structureOf(input), { root: '1' }),
 *
 * 3. Chọn biến thể bằng `mode`:
 *
 *    - 'auto' (mặc định): thử bố cục theo tầng; không sạch, quá rối hoặc quá cao
 *      thì xếp vòng. Kết quả được kiểm lại bằng đúng phép đo của `layoutQuality`
 *      (không chồng đỉnh, không cạnh nào đi sát hay xuyên qua một đỉnh khác); còn
 *      vi phạm thì vòng được nới rộng dần tới khi sạch (tối đa `RING_GROW_MAX`
 *      lần, mỗi lần 15%). Các đỉnh trên elip ở vị trí lồi nên nới vòng luôn làm
 *      tăng khoảng hở; test kiểm điều này trên đồ thị ngẫu nhiên tới 10 đỉnh.
 *    - 'ring': xếp các đỉnh trên một hình elip, thứ tự chọn sao cho ít cạnh cắt
 *      nhau nhất. Hợp với đồ thị có chu trình, đồ thị dày.
 *    - 'layered': xếp theo tầng. Đồ thị có hướng không chu trình (DAG) thì tầng
 *      của một đỉnh là độ dài đường đi dài nhất tới nó, nên mọi cung đều đi về
 *      một phía; đồ thị vô hướng thì tầng là khoảng cách BFS tính từ `root`.
 *      Đồ thị có hướng mà có chu trình thì không chia tầng được: trả về 'ring'.
 *    - 'tree': cây (hoặc rừng) có gốc. Lá được chia đều theo bề ngang, cha nằm
 *      giữa các con, tầng theo độ sâu. Thứ tự các con theo thứ tự cạnh trong
 *      danh sách (cạnh viết trước thì con nằm bên trái), nên muốn "con trái,
 *      con phải" đúng chỗ thì viết cạnh tới con trái trước. Truyền `root` là
 *      gốc; đỉnh không nối tới gốc nào được coi là gốc của một cây riêng.
 *      Đầu vào không phải cây (có cạnh thừa tạo chu trình) vẫn chạy: bố cục chỉ
 *      theo cây BFS từ gốc, cạnh thừa không tham gia nên CÓ THỂ đi xuyên qua một
 *      đỉnh khác. Chỉ bảo đảm không chồng đỉnh và cạnh cha - con không xuyên đỉnh.
 *
 *    Ba biến thể 'ring', 'layered', 'tree' không tự kiểm lại như 'auto'; test
 *    kiểm 'ring' và 'tree' sạch trên dữ liệu ngẫu nhiên, còn 'layered' chỉ bảo
 *    đảm không chồng đỉnh (cạnh nhảy tầng có thể đi sát một đỉnh).
 *
 *    `root` không có trong `ids` thì bị bỏ qua (coi như không truyền); `ids` rỗng
 *    thì trả về mảng rỗng.
 *
 *    `flow` là hướng của các tầng: 'right' (tầng 0 ở bên trái, mặc định của
 *    'auto' và 'layered') hoặc 'down' (tầng 0 ở trên cùng, mặc định của 'tree').
 *
 *    Ví dụ cây nhị phân gốc 1, vẽ từ trên xuống:
 *
 *        layoutNodes(['1', '2', '3', '4'],
 *          [{ from: '1', to: '2' }, { from: '1', to: '3' }, { from: '2', to: '4' }],
 *          { mode: 'tree', root: '1' });
 *
 * Toạ độ trả về nằm trong hệ viewBox của `VizNode` (khoảng 0..100 theo x và
 * 0..70 theo y, tâm ở (50, 35)). Đồ thị lớn (nhiều lá, nhiều tầng) thì toạ độ
 * vượt ra ngoài khoảng đó để các đỉnh không chồng nhau; cảnh đồ thị tự co khung
 * nhìn theo các đỉnh nên vẫn vẽ đủ, chỉ là mỗi đỉnh nhỏ đi. Vì vậy vẫn phải
 * giới hạn cỡ dữ liệu ở ô nhập (8 đỉnh cho đồ thị thường, 15 lá cho cây) để chữ
 * còn đọc được trên điện thoại.
 *
 * CHI PHÍ. 'tree' và 'layered' trên cây gần như tức thời. 'auto' và 'ring' tìm thứ
 * tự trên vòng bằng cách duyệt hết khi có nhiều nhất `RING_EXACT_MAX` = 8 đỉnh
 * (7! thứ tự, mỗi thứ tự đếm cặp cạnh cắt nhau): vài mili giây tới khoảng 0,1
 * giây cho 8 đỉnh 12 cạnh. Nhiều đỉnh hơn thì chỉ đổi chỗ từng cặp (nhanh nhưng
 * không tối ưu). 'auto' chỉ tính xếp vòng khi bố cục theo tầng không dùng được
 * hoặc còn cạnh cắt nhau. Đừng gọi 'auto' / 'ring' trong vòng lặp vẽ; gọi một lần
 * mỗi bộ dữ liệu (player đã nhớ kết quả `graphFor` theo dữ liệu nhập).
 *
 * Kiểm chất lượng một bố cục (trong test) bằng `layoutQuality`.
 */
import { GRAPH } from '../constants';
import type { VizEdge, VizGraph, VizNode } from '../types';

/** Một cạnh, chỉ cần hai đầu mút (`VizEdge` dùng được luôn). */
export interface LayoutLink {
  from: string;
  to: string;
}

export interface LayoutOptions {
  /** Biến thể bố cục; mặc định 'auto'. */
  mode?: 'auto' | 'ring' | 'layered' | 'tree';
  /**
   * Coi cạnh là cung có hướng khi chia tầng ('auto', 'layered'). `layoutGraph`
   * tự lấy theo `graph.directed`.
   */
  directed?: boolean;
  /** Gốc: đỉnh ở tầng 0 khi chia tầng BFS, gốc cây ở 'tree', đỉnh neo bên trái ở 'ring'. */
  root?: string | readonly string[];
  /** Hướng các tầng: 'right' (trái sang phải) hoặc 'down' (trên xuống dưới). */
  flow?: 'right' | 'down';
}

/** Số đo chất lượng của một bố cục. */
export interface LayoutQuality {
  /** Khoảng cách nhỏ nhất giữa hai tâm đỉnh (Infinity khi chỉ có một đỉnh). */
  minNodeDist: number;
  /** Số cặp (cạnh, đỉnh khác hai đầu mút) mà cạnh đi sát hoặc xuyên qua đỉnh. */
  edgeThroughNode: number;
  /** Số cặp cạnh cắt nhau. */
  crossings: number;
}

const R = GRAPH.nodeR;
const CX = 50;
const CY = 35;

/** Ngưỡng của một bố cục đạt: dùng trong `layoutQuality` và trong test. */
export const LAYOUT = {
  /** Hai tâm đỉnh phải cách nhau ít nhất chừng này (hai đỉnh không chạm nhau). */
  nodeGap: 2 * R + 2,
  /** Một cạnh phải cách tâm mọi đỉnh khác ít nhất chừng này. */
  edgeClear: R + 1.6,
} as const;

/** Số đỉnh tối đa còn duyệt hết mọi thứ tự trên vòng; nhiều hơn thì cải thiện dần. */
const RING_EXACT_MAX = 8;
/** Số lần tối đa nới vòng (mỗi lần 15%) khi 'auto' kiểm lại thấy còn chạm. */
const RING_GROW_MAX = 12;
/**
 * Bề dọc tối đa (khoảng cách giữa tâm đỉnh cao nhất và thấp nhất) của bố cục theo
 * tầng mà 'auto' còn nhận, cũng là bề dọc của vòng tới 7 đỉnh. Trên điện thoại cảnh
 * bị giới hạn bởi chiều cao, nên bố cục càng cao thì đỉnh và nhãn trọng số càng
 * nhỏ. Đồ thị mẫu vẽ tay có bề dọc 42, nhưng khi chạy dữ liệu riêng thẻ mô tả cao
 * hơn làm cảnh thấp đi khoảng 8% (168px so với 182px ở màn 360x640), nên bố cục
 * tự động phải thấp hơn mẫu thì chữ mới không nhỏ hơn mẫu.
 */
const AUTO_HEIGHT_MAX = 37;
/** Bán trục ngang tối thiểu của vòng từ 5 đỉnh: cảnh rộng hơn cao nên trải ngang không làm chữ nhỏ đi. */
const RING_RX_MIN = 38;
/** Số cách xếp tối đa của một tầng còn duyệt hết. */
const LAYER_TRIES_MAX = 4000;

type Pair = readonly [number, number];

/** Bố cục ở dạng chỉ số: toạ độ theo chỉ số đỉnh, cạnh là cặp chỉ số. */
interface Placed {
  xs: number[];
  ys: number[];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Khoảng cách từ điểm (px, py) tới đoạn thẳng (ax, ay)-(bx, by). */
function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function orient(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
}

/** Điểm: [số cạnh sát đỉnh, số cặp cạnh cắt nhau, tổng độ dài cạnh (phần trăm đơn vị)]. */
type Score = [number, number, number];

function scoreOf(p: Placed, links: readonly Pair[]): Score {
  const { xs, ys } = p;
  let through = 0;
  let crossings = 0;
  let length = 0;
  for (let i = 0; i < links.length; i++) {
    const [a, b] = links[i];
    length += Math.hypot(xs[a] - xs[b], ys[a] - ys[b]);
    for (let c = 0; c < xs.length; c++) {
      if (c === a || c === b) continue;
      if (segDist(xs[c], ys[c], xs[a], ys[a], xs[b], ys[b]) < LAYOUT.edgeClear) through++;
    }
    for (let j = i + 1; j < links.length; j++) {
      const [c, d] = links[j];
      if (c === a || c === b || d === a || d === b) continue;
      const o1 = orient(xs[a], ys[a], xs[b], ys[b], xs[c], ys[c]);
      const o2 = orient(xs[a], ys[a], xs[b], ys[b], xs[d], ys[d]);
      const o3 = orient(xs[c], ys[c], xs[d], ys[d], xs[a], ys[a]);
      const o4 = orient(xs[c], ys[c], xs[d], ys[d], xs[b], ys[b]);
      if (o1 * o2 < 0 && o3 * o4 < 0) crossings++;
    }
  }
  return [through, crossings, Math.round(length * 100)];
}

function better(a: readonly number[], b: readonly number[]): boolean {
  for (let k = 0; k < a.length; k++) {
    if (a[k] !== b[k]) return a[k] < b[k];
  }
  return false;
}

/** Đổi id sang chỉ số; bỏ cạnh có đầu mút lạ, khuyên và cạnh lặp (kể cả ngược chiều). */
function indexLinks(ids: readonly string[], links: readonly LayoutLink[]): Pair[] {
  const at = new Map(ids.map((id, i) => [id, i]));
  const seen = new Set<string>();
  const out: Pair[] = [];
  for (const l of links) {
    const a = at.get(l.from);
    const b = at.get(l.to);
    if (a === undefined || b === undefined || a === b) continue;
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([a, b]);
  }
  return out;
}

function neighbours(n: number, links: readonly Pair[]): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return adj;
}

// ---------------------------------------------------------------------------
// Xếp vòng
// ---------------------------------------------------------------------------

/** Điểm của một thứ tự trên vòng: số cặp dây cung cắt nhau, rồi tổng độ dài cung. */
function ringCost(slot: readonly number[], n: number, links: readonly Pair[]): number {
  let cost = 0;
  for (let i = 0; i < links.length; i++) {
    const a = slot[links[i][0]];
    const b = slot[links[i][1]];
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    cost += Math.min(hi - lo, n - hi + lo);
    for (let j = i + 1; j < links.length; j++) {
      const c = slot[links[j][0]];
      const d = slot[links[j][1]];
      if (c === a || c === b || d === a || d === b) continue;
      // Hai dây cung cắt nhau khi đúng một đầu của dây này nằm giữa hai đầu dây kia.
      if (c > lo && c < hi !== (d > lo && d < hi)) cost += 1000;
    }
  }
  return cost;
}

/** Vị trí trên vòng của từng đỉnh (`slot[đỉnh]`), đỉnh `anchor` ở vị trí 0. */
function ringSlots(n: number, links: readonly Pair[], anchor: number): number[] {
  const rest = Array.from({ length: n }, (_, i) => i).filter((i) => i !== anchor);
  const slot = Array<number>(n).fill(0);
  if (n <= RING_EXACT_MAX) {
    // Duyệt hết theo thứ tự từ điển, giữ thứ tự tốt nhất gặp đầu tiên.
    let best: number[] = [];
    let bestCost = Infinity;
    const used = Array<boolean>(n).fill(false);
    const fill = (pos: number) => {
      if (pos === n) {
        const cost = ringCost(slot, n, links);
        if (cost < bestCost) {
          bestCost = cost;
          best = [...slot];
        }
        return;
      }
      for (const v of rest) {
        if (used[v]) continue;
        used[v] = true;
        slot[v] = pos;
        fill(pos + 1);
        used[v] = false;
      }
    };
    fill(1);
    return best;
  }
  // Nhiều đỉnh: bắt đầu từ thứ tự duyệt theo chiều sâu, đổi chỗ từng cặp tới khi hết lợi.
  const adj = neighbours(n, links);
  const order: number[] = [];
  const seen = Array<boolean>(n).fill(false);
  const visit = (u: number) => {
    seen[u] = true;
    order.push(u);
    for (const v of [...adj[u]].sort((p, q) => p - q)) if (!seen[v]) visit(v);
  };
  visit(anchor);
  for (const v of rest) if (!seen[v]) visit(v);
  order.forEach((v, pos) => {
    slot[v] = pos;
  });
  let cost = ringCost(slot, n, links);
  for (let sweep = 0; sweep < 20; sweep++) {
    let improved = false;
    for (let i = 0; i < rest.length; i++) {
      for (let j = i + 1; j < rest.length; j++) {
        const a = rest[i];
        const b = rest[j];
        [slot[a], slot[b]] = [slot[b], slot[a]];
        const next = ringCost(slot, n, links);
        if (next < cost) {
          cost = next;
          improved = true;
        } else {
          [slot[a], slot[b]] = [slot[b], slot[a]];
        }
      }
    }
    if (!improved) break;
  }
  return slot;
}

function placeRing(n: number, links: readonly Pair[], anchor: number, grow = 1): Placed {
  if (n === 1) return { xs: [CX], ys: [CY] };
  const slot = ringSlots(n, links, anchor);
  // Bán trục dọc đủ lớn để hai đỉnh kề không chạm nhau và dây cung nối hai đỉnh
  // cách một vị trí không đi sát đỉnh nằm giữa; không lớn hơn mức cần (tới 7 đỉnh
  // thì bề dọc của vòng không quá AUTO_HEIGHT_MAX, 8 đỉnh cần khoảng 41,3) để đỉnh
  // và nhãn không bị nhỏ.
  const step = (2 * Math.PI) / n;
  const ry =
    grow *
    Math.max(
      Math.min(AUTO_HEIGHT_MAX / 2, 7.5 + 3 * n),
      (LAYOUT.nodeGap / 2 + 0.2) / Math.sin(step / 2),
      n >= 5 ? (LAYOUT.edgeClear + 0.05) / (1 - Math.cos(step)) : 0,
    );
  const rx = n >= 5 ? Math.max(ry * 1.6, RING_RX_MIN * grow) : ry * 1.6;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let v = 0; v < n; v++) {
    // Vị trí 0 ở mép trái, đi theo chiều kim đồng hồ.
    const angle = Math.PI + slot[v] * step;
    xs.push(CX + rx * Math.cos(angle));
    ys.push(CY + ry * Math.sin(angle));
  }
  return { xs, ys };
}

// ---------------------------------------------------------------------------
// Chia tầng
// ---------------------------------------------------------------------------

/** Tầng của từng đỉnh theo đường đi dài nhất; null khi đồ thị có chu trình. */
function longestPathLayers(n: number, links: readonly Pair[]): number[] | null {
  const out: number[][] = Array.from({ length: n }, () => []);
  const indeg = Array<number>(n).fill(0);
  for (const [a, b] of links) {
    out[a].push(b);
    indeg[b]++;
  }
  const layer = Array<number>(n).fill(0);
  const queue: number[] = [];
  for (let v = 0; v < n; v++) if (indeg[v] === 0) queue.push(v);
  let done = 0;
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    done++;
    for (const v of out[u]) {
      layer[v] = Math.max(layer[v], layer[u] + 1);
      if (--indeg[v] === 0) queue.push(v);
    }
  }
  return done === n ? layer : null;
}

/** Tầng của từng đỉnh theo khoảng cách BFS từ các gốc (thành phần khác bắt đầu lại từ tầng 0). */
function bfsLayers(n: number, links: readonly Pair[], roots: readonly number[]): number[] {
  const adj = neighbours(n, links);
  const layer = Array<number>(n).fill(-1);
  const starts = [...roots, ...Array.from({ length: n }, (_, i) => i)];
  for (const s of starts) {
    if (layer[s] !== -1) continue;
    layer[s] = 0;
    const queue = [s];
    for (let head = 0; head < queue.length; head++) {
      const u = queue[head];
      for (const v of adj[u]) {
        if (layer[v] !== -1) continue;
        layer[v] = layer[u] + 1;
        queue.push(v);
      }
    }
  }
  return layer;
}

/** Số cách đặt k đỉnh (có thứ tự) vào h nửa ô sao cho hai đỉnh cách nhau ít nhất 2 nửa ô. */
function placementCount(k: number, h: number): number {
  const free = h - (k - 1);
  if (free < k) return 0;
  let count = 1;
  for (let i = 0; i < k; i++) count *= free - i;
  return count;
}

/**
 * Xếp các tầng với `slots` ô mỗi tầng: thử lần lượt từng tầng mọi cách đặt đỉnh
 * vào các nửa ô (giữ các tầng khác), nhận cách ít cạnh sát đỉnh, ít cắt nhau và
 * cạnh ngắn nhất; lặp tới khi không tầng nào cải thiện được nữa.
 */
function placeLayersWith(
  layer: readonly number[],
  links: readonly Pair[],
  flow: 'right' | 'down',
  slots: number,
): { placed: Placed; score: Score } {
  const n = layer.length;
  const count = Math.max(...layer) + 1;
  const groups: number[][] = Array.from({ length: count }, () => []);
  layer.forEach((l, v) => groups[l].push(v));
  const half = 2 * slots - 1;
  const mid = (half - 1) / 2;
  const across = flow === 'right' ? 50 : 80;
  const along = flow === 'right' ? 80 : 50;
  const slotGap = slots > 1 ? clamp(across / (slots - 1), 12, flow === 'right' ? 22 : 24) : 0;
  const layerGap = count > 1 ? clamp(along / (count - 1), 14, flow === 'right' ? 30 : 20) : 0;
  const pos = Array<number>(n).fill(0);
  for (const g of groups) {
    g.forEach((v, i) => {
      pos[v] = mid - (g.length - 1) + 2 * i;
    });
  }
  const place = (): Placed => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let v = 0; v < n; v++) {
      const a = (layer[v] - (count - 1) / 2) * layerGap;
      const c = ((pos[v] - mid) * slotGap) / 2;
      xs.push(flow === 'right' ? CX + a : CX + c);
      ys.push(flow === 'right' ? CY + c : CY + a);
    }
    return { xs, ys };
  };
  const full = (): number[] => {
    let spread = 0;
    for (let v = 0; v < n; v++) spread += Math.abs(pos[v] - mid);
    return [...scoreOf(place(), links), spread];
  };

  let best = full();
  for (let sweep = 0; sweep < 6; sweep++) {
    let improved = false;
    const order = sweep % 2 === 0 ? groups : [...groups].reverse();
    for (const g of order) {
      const k = g.length;
      // Nhiều cách quá thì chỉ đổi thứ tự trên các vị trí đang có; vẫn quá nhiều thì giữ nguyên.
      const anywhere = placementCount(k, half) <= LAYER_TRIES_MAX;
      if (!anywhere && k > 6) continue;
      const fixed = g.map((v) => pos[v]).sort((p, q) => p - q);
      const keep = g.map((v) => pos[v]);
      let bestPos = keep;
      const used = Array<boolean>(k).fill(false);
      const fill = (i: number, from: number) => {
        if (i === k) {
          const s = full();
          if (better(s, best)) {
            best = s;
            bestPos = g.map((v) => pos[v]);
          }
          return;
        }
        const lo = anywhere ? from : fixed[i];
        const hi = anywhere ? half - 1 - 2 * (k - 1 - i) : fixed[i];
        for (let at = lo; at <= hi; at++) {
          for (let j = 0; j < k; j++) {
            if (used[j]) continue;
            used[j] = true;
            pos[g[j]] = at;
            fill(i + 1, at + 2);
            used[j] = false;
          }
        }
      };
      fill(0, 0);
      g.forEach((v, i) => {
        pos[v] = bestPos[i];
      });
      if (bestPos !== keep) improved = true;
    }
    if (!improved) break;
  }
  return { placed: place(), score: [best[0], best[1], best[2]] };
}

/** Xếp theo tầng; còn cạnh sát đỉnh thì nới thêm ô trống cho mỗi tầng rồi thử lại. */
function placeLayers(
  layer: readonly number[],
  links: readonly Pair[],
  flow: 'right' | 'down',
): { placed: Placed; score: Score; widest: number } {
  const sizes = new Map<number, number>();
  for (const l of layer) sizes.set(l, (sizes.get(l) ?? 0) + 1);
  const widest = Math.max(...sizes.values());
  // Cạnh nối hai đỉnh cùng tầng hoặc nhảy qua tầng cần chỗ trống để né đỉnh nằm giữa.
  const spans = links.some(([a, b]) => Math.abs(layer[a] - layer[b]) !== 1);
  let found = placeLayersWith(layer, links, flow, widest + (spans ? 1 : 0));
  for (let extra = spans ? 2 : 1; found.score[0] > 0 && extra <= 3; extra++) {
    const next = placeLayersWith(layer, links, flow, widest + extra);
    if (better(next.score, found.score)) found = next;
  }
  return { ...found, widest };
}

// ---------------------------------------------------------------------------
// Cây có gốc
// ---------------------------------------------------------------------------

function placeTree(
  n: number,
  links: readonly Pair[],
  roots: readonly number[],
  flow: 'right' | 'down',
): Placed {
  // Danh sách kề giữ thứ tự cạnh: con nào có cạnh viết trước thì đứng trước.
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const depth = Array<number>(n).fill(-1);
  const kids: number[][] = Array.from({ length: n }, () => []);
  const tops: number[] = [];
  for (const s of [...roots, ...Array.from({ length: n }, (_, i) => i)]) {
    if (depth[s] !== -1) continue;
    tops.push(s);
    depth[s] = 0;
    const queue = [s];
    for (let head = 0; head < queue.length; head++) {
      const u = queue[head];
      for (const v of adj[u]) {
        if (depth[v] !== -1) continue;
        depth[v] = depth[u] + 1;
        kids[u].push(v);
        queue.push(v);
      }
    }
  }
  // Lá nhận số thứ tự liên tiếp, cha nằm giữa con đầu và con cuối.
  const across = Array<number>(n).fill(0);
  let leaves = 0;
  const walk = (u: number) => {
    if (kids[u].length === 0) {
      across[u] = leaves++;
      return;
    }
    for (const v of kids[u]) walk(v);
    across[u] = (across[kids[u][0]] + across[kids[u][kids[u].length - 1]]) / 2;
  };
  for (const s of tops) walk(s);
  const levels = Math.max(...depth) + 1;
  const wide = flow === 'down';
  const leafGap = leaves > 1 ? clamp((wide ? 80 : 50) / (leaves - 1), 12, wide ? 24 : 20) : 0;
  let levelGap = levels > 1 ? clamp((wide ? 50 : 80) / (levels - 1), 13, wide ? 20 : 28) : 0;
  const place = (): Placed => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let v = 0; v < n; v++) {
      const c = (across[v] - (leaves - 1) / 2) * leafGap;
      const a = (depth[v] - (levels - 1) / 2) * levelGap;
      xs.push(wide ? CX + c : CX + a);
      ys.push(wide ? CY + a : CY + c);
    }
    return { xs, ys };
  };
  // Chỉ tính các cạnh cha - con của cây (cạnh thừa, nếu có, không tham gia bố cục).
  const treeLinks: Pair[] = [];
  kids.forEach((list, u) => list.forEach((v) => treeLinks.push([u, v])));
  // Cha có nhiều con thì cạnh tới con ở xa nằm thoải, đi sát các con ở gần: nới
  // khoảng cách giữa hai tầng tới khi mọi cạnh đủ dốc.
  let placed = place();
  for (let k = 0; k < 12 && scoreOf(placed, treeLinks)[0] > 0; k++) {
    levelGap *= 1.2;
    placed = place();
  }
  return placed;
}

/** Khoảng cách giữa giá trị lớn nhất và nhỏ nhất. */
function spanOf(values: readonly number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/** Bố cục đạt: không chồng đỉnh và không cạnh nào đi sát hay xuyên qua đỉnh khác. */
function isClean(p: Placed, links: readonly Pair[]): boolean {
  for (let i = 0; i < p.xs.length; i++) {
    for (let j = i + 1; j < p.xs.length; j++) {
      if (Math.hypot(p.xs[i] - p.xs[j], p.ys[i] - p.ys[j]) < LAYOUT.nodeGap) return false;
    }
  }
  return scoreOf(p, links)[0] === 0;
}

// ---------------------------------------------------------------------------
// Hàm công khai
// ---------------------------------------------------------------------------

/**
 * Tính toạ độ cho các đỉnh.
 *
 * Parameters
 * ----------
 * ids : id các đỉnh, theo thứ tự muốn trả về.
 * links : các cạnh (`VizEdge` dùng được luôn). Khuyên, cạnh lặp và cạnh có đầu
 *     mút không nằm trong `ids` bị bỏ qua khi tính.
 * options : biến thể và tham số bố cục, xem `LayoutOptions` và chú thích đầu file.
 *
 * Returns
 * -------
 * VizNode[]
 *     Mỗi đỉnh một phần tử `{ id, x, y }`, cùng thứ tự với `ids`, toạ độ làm
 *     tròn hai chữ số thập phân.
 */
export function layoutNodes(
  ids: readonly string[],
  links: readonly LayoutLink[],
  options: LayoutOptions = {},
): VizNode[] {
  const n = ids.length;
  if (n === 0) return [];
  const mode = options.mode ?? 'auto';
  const pairs = indexLinks(ids, links);
  const rootIds = options.root === undefined ? [] : typeof options.root === 'string' ? [options.root] : options.root;
  const roots = rootIds.map((id) => ids.indexOf(id)).filter((i) => i >= 0);
  const anchor = roots[0] ?? 0;

  let placed: Placed;
  if (mode === 'tree') {
    placed = placeTree(n, pairs, roots, options.flow ?? 'down');
  } else if (mode === 'ring') {
    placed = placeRing(n, pairs, anchor);
  } else {
    const flow = options.flow ?? 'right';
    const dag = options.directed ? longestPathLayers(n, pairs) : null;
    if (mode === 'layered') {
      if (options.directed && !dag) placed = placeRing(n, pairs, anchor);
      else placed = placeLayers(dag ?? bfsLayers(n, pairs, roots), pairs, flow).placed;
    } else {
      // Tự chọn: nhận bố cục theo tầng khi nó sạch, không quá cao và không rối hơn
      // xếp vòng. Xếp vòng tốn công nên chỉ tính khi cần so số cạnh cắt nhau.
      let ring: Placed | null = null;
      const ringOf = (): Placed => (ring ??= placeRing(n, pairs, anchor));
      let chosen: Placed | null = null;
      const tries = dag ? [dag, bfsLayers(n, pairs, roots)] : [bfsLayers(n, pairs, roots)];
      for (const layer of tries) {
        const found = placeLayers(layer, pairs, flow);
        if (found.score[0] > 0 || found.widest > 5) continue;
        if (flow === 'right' && spanOf(found.placed.ys) > AUTO_HEIGHT_MAX) continue;
        if (found.score[1] > 0 && found.score[1] > scoreOf(ringOf(), pairs)[1]) continue;
        chosen = found.placed;
        break;
      }
      placed = chosen ?? ringOf();
      // Kiểm lại bằng đúng phép đo của layoutQuality; còn chạm thì nới vòng dần.
      for (let k = 1; k <= RING_GROW_MAX && !isClean(placed, pairs); k++) {
        placed = placeRing(n, pairs, anchor, 1.15 ** k);
      }
    }
  }
  const round = (v: number) => Math.round(v * 100) / 100;
  return ids.map((id, i) => ({ id, x: round(placed.xs[i]), y: round(placed.ys[i]) }));
}

/**
 * Trả về bản sao của đồ thị với toạ độ đỉnh tính tự động (nhãn đỉnh, cạnh và
 * trọng số giữ nguyên). `options.directed` mặc định lấy theo `graph.directed`.
 */
export function layoutGraph(graph: VizGraph, options: LayoutOptions = {}): VizGraph {
  const at = new Map(
    layoutNodes(
      graph.nodes.map((v) => v.id),
      graph.edges,
      { directed: graph.directed, ...options },
    ).map((v) => [v.id, v]),
  );
  return {
    directed: graph.directed,
    nodes: graph.nodes.map((v) => ({ ...v, x: at.get(v.id)?.x ?? v.x, y: at.get(v.id)?.y ?? v.y })),
    edges: graph.edges.map((e) => ({ ...e })),
  };
}

/**
 * Dựng đồ thị n đỉnh (id '1'..'n') từ các bộ số `u v` hoặc `u v w`, chưa có toạ
 * độ (mọi đỉnh ở (0, 0)): đủ cho `buildTrace`, còn để vẽ thì đưa qua `layoutGraph`.
 *
 * Parameters
 * ----------
 * n : số đỉnh.
 * tuples : mỗi bộ là một cạnh `[u, v]` hoặc `[u, v, w]`, theo thứ tự nhập.
 * options.directed : đồ thị có hướng hay không.
 * options.weighted : lấy số thứ ba của mỗi bộ làm trọng số.
 * options.edgeId : cách đặt id cạnh; mặc định `${u}-${v}`.
 */
export function graphFromEdges(
  n: number,
  tuples: readonly (readonly number[])[],
  options: { directed: boolean; weighted?: boolean; edgeId?: (u: number, v: number) => string },
): VizGraph {
  const edgeId = options.edgeId ?? ((u: number, v: number) => `${u}-${v}`);
  return {
    directed: options.directed,
    nodes: Array.from({ length: n }, (_, i) => ({ id: String(i + 1), x: 0, y: 0 })),
    edges: tuples.map(([u, v, w]): VizEdge => {
      const edge: VizEdge = { id: edgeId(u, v), from: String(u), to: String(v) };
      if (options.weighted) edge.weight = w;
      return edge;
    }),
  };
}

/**
 * Đo chất lượng một bố cục: đạt khi `minNodeDist >= LAYOUT.nodeGap` (không chồng
 * đỉnh) và `edgeThroughNode === 0` (không cạnh nào đi xuyên hay sát một đỉnh khác).
 */
export function layoutQuality(nodes: readonly VizNode[], links: readonly LayoutLink[]): LayoutQuality {
  const placed: Placed = { xs: nodes.map((v) => v.x), ys: nodes.map((v) => v.y) };
  const [edgeThroughNode, crossings] = scoreOf(
    placed,
    indexLinks(
      nodes.map((v) => v.id),
      links,
    ),
  );
  let minNodeDist = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      minNodeDist = Math.min(minNodeDist, Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y));
    }
  }
  return { minNodeDist, edgeThroughNode, crossings };
}
