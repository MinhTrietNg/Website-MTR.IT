/**
 * Ô nhập "Dữ liệu của em" dùng chung cho các mô phỏng đồ thị: số đỉnh `n`,
 * danh sách cạnh `edges` (mỗi dòng `u v` hoặc `u v w`) và đỉnh xuất phát `s`.
 *
 * Cách dùng trong một file mô phỏng:
 *
 *     input: {
 *       fields: [nodeCountField(7), edgeListField({ sample: RAW }), sourceField(1)],
 *       check: (v) => graphIssues(v, { directed: false }),
 *     },
 *
 * rồi đọc dữ liệu trong `buildTrace` và `graphFor` bằng `readGraphInput`.
 */
import { inputInt, inputTuples, toTuples } from '../customInput';
import type {
  VizInputIssue,
  VizInputValues,
  VizIntField,
  VizIntTuplesField,
} from '../types';

/** Giới hạn cỡ đồ thị học sinh nhập, để cảnh còn đọc được ở màn hình 360px. */
export const GRAPH_INPUT = {
  minNodes: 2,
  maxNodes: 8,
  /**
   * Đồ thị có trọng số nhận ít đỉnh hơn: 8 đỉnh dày buộc phải xếp vòng cao hơn đồ
   * thị mẫu, làm nhãn trọng số ở màn 360px nhỏ hơn nhãn của mẫu.
   */
  maxWeightedNodes: 7,
  maxEdges: 12,
} as const;

/**
 * Ô số đỉnh `n`.
 *
 * Parameters
 * ----------
 * sample : số đỉnh của dữ liệu mẫu.
 * weighted : đồ thị có trọng số (mặc định không); khi đó n tối đa là
 *     `GRAPH_INPUT.maxWeightedNodes` thay vì `GRAPH_INPUT.maxNodes`.
 */
export function nodeCountField(sample: number, weighted = false): VizIntField {
  const max = weighted ? GRAPH_INPUT.maxWeightedNodes : GRAPH_INPUT.maxNodes;
  return {
    id: 'n',
    label: 'Số đỉnh n',
    kind: 'int',
    default: sample,
    min: GRAPH_INPUT.minNodes,
    max,
    // Một lý do cho cả hai cận: lời báo "nằm ngoài khoảng" dùng chung cho n quá nhỏ và quá lớn.
    rangeWhy:
      `vì cần ít nhất ${GRAPH_INPUT.minNodes} đỉnh mới có cạnh để duyệt, và ` +
      (weighted
        ? `nhãn trọng số chỉ đọc rõ trên điện thoại khi đồ thị có nhiều nhất ${max} đỉnh`
        : `hình vẽ chỉ rõ trên điện thoại khi đồ thị có nhiều nhất ${max} đỉnh`),
    hint: `Các đỉnh được đánh số từ 1 đến n (n từ ${GRAPH_INPUT.minNodes} đến ${max}).`,
  };
}

/** Ô đỉnh xuất phát `s`. */
export function sourceField(sample: number, label = 'Đỉnh xuất phát s'): VizIntField {
  return {
    id: 's',
    label,
    kind: 'int',
    default: sample,
    min: 1,
    max: GRAPH_INPUT.maxNodes,
    rangeWhy: `vì đồ thị có nhiều nhất ${GRAPH_INPUT.maxNodes} đỉnh`,
  };
}

/**
 * Ô danh sách cạnh `edges`.
 *
 * Parameters
 * ----------
 * options.sample : các cạnh mẫu, mỗi cạnh `[u, v]` hoặc `[u, v, w]`.
 * options.directed : đồ thị có hướng (cạnh `u v` là cung u → v).
 * options.weight : khai báo thì mỗi cạnh có thêm trọng số `w` trong khoảng này;
 *     `why` giải thích khoảng giá trị và phải đúng cho cả hai cận (lời báo "nằm
 *     ngoài khoảng" dùng chung một lý do). Cận dưới có lý do riêng của thuật toán
 *     (ví dụ Dijkstra không nhận cạnh âm) thì khai thêm `atLeast`: ô nhập vẫn đọc
 *     được số từ `min`, còn `graphIssues` (với `rules.minWeight` cùng giá trị) báo
 *     lỗi riêng kèm đúng lý do đó; lời gợi ý của ô ghi khoảng từ `atLeast` tới `max`.
 * options.label : nhãn riêng của ô, thay nhãn mặc định.
 */
export function edgeListField(options: {
  sample: readonly (readonly number[])[];
  directed?: boolean;
  weight?: { min: number; max: number; why: string; atLeast?: number };
  label?: string;
}): VizIntTuplesField {
  const { sample, directed = false, weight } = options;
  const shape = weight ? 'u v w' : 'u v';
  const meaning = directed ? 'cung đi từ u tới v' : 'cạnh nối u với v';
  return {
    id: 'edges',
    label: options.label ?? (directed ? 'Danh sách cung (có hướng)' : 'Danh sách cạnh'),
    kind: 'int-tuples',
    size: weight ? 3 : 2,
    noun: directed ? 'cung' : 'cạnh',
    default: sample.map((t) => [...t]),
    min: 1,
    max: GRAPH_INPUT.maxNodes,
    rangeWhy: `vì đồ thị có nhiều nhất ${GRAPH_INPUT.maxNodes} đỉnh, đánh số từ 1`,
    parts: weight
      ? [{ name: 'u' }, { name: 'v' }, { name: 'w', min: weight.min, max: weight.max, rangeWhy: weight.why }]
      : [{ name: 'u' }, { name: 'v' }],
    minLength: 1,
    maxLength: GRAPH_INPUT.maxEdges,
    lengthWhy: 'để hình vẽ không rối và nhãn còn đọc được trên điện thoại',
    hint:
      `Mỗi dòng một ${directed ? 'cung' : 'cạnh'} dạng "${shape}": ${meaning}` +
      `${weight ? `, trọng số w từ ${weight.atLeast ?? weight.min} đến ${weight.max}` : ''}. ` +
      `Nhiều nhất ${GRAPH_INPUT.maxEdges} dòng.`,
  };
}

/** Dữ liệu đồ thị đã đọc từ ô nhập (hoặc dữ liệu mẫu khi không có `input`). */
export interface GraphInput {
  n: number;
  /** Các cạnh theo thứ tự nhập, mỗi cạnh `[u, v]` hoặc `[u, v, w]`. */
  edges: number[][];
  s: number;
}

/**
 * Đọc `n`, `edges`, `s` từ dữ liệu đã kiểm; thiếu ô nào thì lấy theo `sample`.
 *
 * Parameters
 * ----------
 * input : dữ liệu của em (undefined: chạy dữ liệu mẫu).
 * sample : dữ liệu mẫu của mô phỏng.
 * size : số lượng số của một cạnh (2, hoặc 3 khi có trọng số).
 */
export function readGraphInput(
  input: VizInputValues | undefined,
  sample: { n: number; edges: readonly (readonly number[])[]; s?: number },
  size: 2 | 3,
): GraphInput {
  return {
    n: inputInt(input, 'n', sample.n),
    edges: inputTuples(input, 'edges', size, sample.edges),
    s: inputInt(input, 's', sample.s ?? 1),
  };
}

/** Hai đồ thị có cùng số đỉnh và cùng danh sách cạnh (kể cả thứ tự và trọng số). */
export function sameGraph(
  a: { n: number; edges: readonly (readonly number[])[] },
  b: { n: number; edges: readonly (readonly number[])[] },
): boolean {
  return a.n === b.n && JSON.stringify(a.edges) === JSON.stringify(b.edges);
}

/** Các đỉnh (1..n) không tới được từ `from` khi coi mọi cạnh là vô hướng. */
export function unreachable(n: number, edges: readonly (readonly number[])[], from: number): number[] {
  const adj: number[][] = Array.from({ length: n + 1 }, () => []);
  for (const [u, v] of edges) {
    if (u < 1 || v < 1 || u > n || v > n) continue;
    adj[u].push(v);
    adj[v].push(u);
  }
  const seen = Array<boolean>(n + 1).fill(false);
  const stack = [from];
  seen[from] = true;
  while (stack.length > 0) {
    const u = stack.pop() as number;
    for (const v of adj[u]) {
      if (seen[v]) continue;
      seen[v] = true;
      stack.push(v);
    }
  }
  const out: number[] = [];
  for (let v = 1; v <= n; v++) if (!seen[v]) out.push(v);
  return out;
}

/**
 * Ràng buộc chung giữa `n`, `edges` và `s` của một đồ thị nhập tay, dùng làm
 * `VizInputSpec.check`: đầu mút nằm trong 1..n, không khuyên, không cạnh trùng,
 * `s` nằm trong 1..n, và (nếu yêu cầu) đồ thị liên thông.
 *
 * Parameters
 * ----------
 * values : các ô đã đọc được (ô lỗi vắng mặt).
 * rules.directed : đồ thị có hướng; khi đó `u v` và `v u` là hai cung khác nhau.
 * rules.weighted : mỗi cạnh có ba số `u v w`.
 * rules.loopWhy : lý do không nhận khuyên, thay lý do mặc định.
 * rules.duplicateWhy : lý do không nhận cạnh trùng, thay lý do mặc định.
 * rules.connectedWhy : khai báo thì đồ thị phải liên thông; đây là lý do.
 * rules.minWeight : khai báo thì trọng số nhỏ hơn `value` bị chặn kèm lý do `why`
 *     (lý do của thuật toán, khác với lý do "nhãn không vừa" của khoảng giá trị).
 * rules.source : mô phỏng có ô `s` (mặc định có).
 *
 * Returns
 * -------
 * VizInputIssue[]
 *     Lỗi đầu tiên của mỗi ô; mảng rỗng khi hợp lệ.
 */
export function graphIssues(
  values: Partial<VizInputValues>,
  rules: {
    directed: boolean;
    weighted?: boolean;
    loopWhy?: string;
    duplicateWhy?: string;
    connectedWhy?: string;
    minWeight?: { value: number; why: string };
    source?: boolean;
  },
): VizInputIssue[] {
  const issues: VizInputIssue[] = [];
  const n = typeof values.n === 'number' ? values.n : undefined;
  if (n === undefined) return issues;
  const noun = rules.directed ? 'cung' : 'cạnh';
  const Noun = rules.directed ? 'Cung' : 'Cạnh';
  const nth = (k: number) => (k === 0 ? 'đầu tiên' : `thứ ${k + 1}`);
  const s = values.s;
  if (rules.source !== false && typeof s === 'number' && s > n) {
    issues.push({
      field: 's',
      message: `Đỉnh xuất phát s = ${s} không có trong đồ thị: đồ thị chỉ có n = ${n} đỉnh, đánh số từ 1 đến ${n}.`,
    });
  }
  if (!Array.isArray(values.edges)) return issues;
  const edges = toTuples(values.edges, rules.weighted ? 3 : 2);
  const edgeIssue = (message: string) => issues.push({ field: 'edges', message });
  // Có hướng: u → v và v → u là hai cung khác nhau (hình vẽ tách được), chỉ cấm lặp cùng chiều.
  const duplicateWhy = rules.directed
    ? 'Mỗi cung chỉ nhập một lần vì hình vẽ không tách được hai cung cùng chiều chồng lên nhau ' +
      '(cung ngược chiều thì nhập được)'
    : 'Mỗi cặp đỉnh chỉ nhập một cạnh vì hình vẽ không tách được hai cạnh chồng lên nhau';
  const seen = new Map<string, number>();
  for (let k = 0; k < edges.length; k++) {
    const [u, v] = edges[k];
    const bad = u > n ? u : v > n ? v : 0;
    if (bad) {
      edgeIssue(
        `${Noun} ${nth(k)} (${u} ${v}): đỉnh ${bad} không có trong đồ thị, vì đồ thị chỉ có n = ${n} đỉnh ` +
          `(đánh số từ 1 đến ${n}). Tăng n hoặc sửa ${noun} này.`,
      );
      return issues;
    }
    const w = edges[k][2];
    if (rules.minWeight && w < rules.minWeight.value) {
      const how = rules.minWeight.value === 0 ? 'là số âm' : `nhỏ hơn ${rules.minWeight.value}`;
      edgeIssue(`${Noun} ${nth(k)} (${u} ${v} ${w}): trọng số w = ${w} ${how}. ${rules.minWeight.why}.`);
      return issues;
    }
    if (u === v) {
      edgeIssue(
        `${Noun} ${nth(k)} nối đỉnh ${u} với chính nó (khuyên). ` +
          `${rules.loopWhy ?? 'Hình vẽ không thể hiện được khuyên, và khuyên không làm đổi kết quả của thuật toán này'}; hãy bỏ ${noun} đó.`,
      );
      return issues;
    }
    const key = rules.directed || u < v ? `${u},${v}` : `${v},${u}`;
    const first = seen.get(key);
    if (first !== undefined) {
      const [a, b] = edges[first];
      const same = rules.directed
        ? `cùng là cung ${u} → ${v}`
        : `đồ thị vô hướng nên ${a} ${b} và ${u} ${v} là cùng một cạnh`;
      edgeIssue(
        `${Noun} ${nth(k)} (${u} ${v}) trùng với ${noun} ${nth(first)} (${a} ${b}): ${same}. ` +
          `${rules.duplicateWhy ?? duplicateWhy}.`,
      );
      return issues;
    }
    seen.set(key, k);
  }
  if (rules.connectedWhy) {
    const lost = unreachable(n, edges, 1);
    if (lost.length > 0) {
      edgeIssue(
        `Đồ thị chưa liên thông: từ đỉnh 1 không đi tới được đỉnh ${lost.join(', ')}. ` +
          `${rules.connectedWhy}. Thêm cạnh nối các đỉnh đó hoặc giảm n.`,
      );
    }
  }
  return issues;
}
