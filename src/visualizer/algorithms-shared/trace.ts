/** Tiện ích dùng chung cho các file thuật toán BFS, DFS, Dijkstra, topo sort. */
import type {
  EdgeState,
  NodeState,
  StructureItem,
  StructureView,
  TraceStep,
  VizGraph,
} from '../types';

/** Trả về hàm tìm số dòng (đánh số từ 1) theo chuỗi con duy nhất trong code. */
export function lineFinder(code: string): (needle: string) => number {
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  return (needle: string) => {
    const hits = lines.filter((l) => l.includes(needle)).length;
    if (hits !== 1) {
      throw new Error(`Chuỗi "${needle}" xuất hiện ${hits} lần trong code`);
    }
    return lines.findIndex((l) => l.includes(needle)) + 1;
  };
}

/** Danh sách kề có kèm id cạnh, sắp theo id đỉnh kề tăng dần. */
export interface AdjEntry {
  to: string;
  edgeId: string;
  weight: number;
}

export function buildAdjacency(graph: VizGraph): Map<string, AdjEntry[]> {
  const adj = new Map<string, AdjEntry[]>();
  for (const n of graph.nodes) adj.set(n.id, []);
  for (const e of graph.edges) {
    const w = e.weight ?? 1;
    adj.get(e.from)?.push({ to: e.to, edgeId: e.id, weight: w });
    if (!graph.directed) adj.get(e.to)?.push({ to: e.from, edgeId: e.id, weight: w });
  }
  for (const list of adj.values()) list.sort((a, b) => Number(a.to) - Number(b.to));
  return adj;
}

/** Ghi lại trạng thái đồ thị và chụp snapshot sâu thành TraceStep. */
export class TraceRecorder {
  readonly steps: TraceStep[] = [];
  nodes: Record<string, NodeState> = {};
  edges: Record<string, EdgeState> = {};
  badges: Record<string, string> = {};

  constructor(graph: VizGraph) {
    for (const n of graph.nodes) this.nodes[n.id] = 'default';
    for (const e of graph.edges) this.edges[e.id] = 'default';
  }

  snap(
    line: number | number[],
    description: string,
    structures: StructureView[],
    variables?: Record<string, string>,
  ): void {
    this.steps.push({
      line: Array.isArray(line) ? [...line] : line,
      description,
      nodes: { ...this.nodes },
      edges: { ...this.edges },
      badges: { ...this.badges },
      structures: structures.map((s) => ({
        kind: s.kind,
        title: s.title,
        items: s.items.map((it) => ({ ...it })),
      })),
      variables: variables ? { ...variables } : undefined,
    });
  }
}

/** Tạo mảng hiển thị dạng ô; `mark` là chỉ số đỉnh vừa thay đổi. */
export function arrayView(
  title: string,
  ids: string[],
  value: (id: string) => string,
  mark?: string,
): StructureView {
  return {
    kind: 'array',
    title,
    items: ids.map((id) => ({
      label: id,
      value: value(id),
      state: id === mark ? 'active' : 'default',
    })),
  };
}

/** Chuyển danh sách nhãn thành item, đánh dấu một vị trí nếu cần. */
export function itemsOf(
  labels: string[],
  marks: Partial<Record<number, StructureItem['state']>> = {},
): StructureItem[] {
  return labels.map((label, i) => ({ label, state: marks[i] ?? 'default' }));
}

export const INF_TEXT = '∞';
