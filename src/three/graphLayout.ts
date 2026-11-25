import type { VizGraph } from '@/visualizer/types';

/** Toạ độ 3D thuần số (không phụ thuộc three để dùng được ở mọi nơi). */
export type Vec3 = [number, number, number];

/** Đồ thị mẫu 8 đỉnh, dùng khi không truyền graph. */
export const SAMPLE_GRAPH: VizGraph = {
  directed: false,
  nodes: [
    { id: '1', x: 12, y: 35 },
    { id: '2', x: 32, y: 14 },
    { id: '3', x: 32, y: 56 },
    { id: '4', x: 52, y: 8 },
    { id: '5', x: 54, y: 36 },
    { id: '6', x: 52, y: 62 },
    { id: '7', x: 74, y: 22 },
    { id: '8', x: 88, y: 50 },
  ],
  edges: [
    { id: 'e12', from: '1', to: '2' },
    { id: 'e13', from: '1', to: '3' },
    { id: 'e24', from: '2', to: '4' },
    { id: 'e25', from: '2', to: '5' },
    { id: 'e35', from: '3', to: '5' },
    { id: 'e36', from: '3', to: '6' },
    { id: 'e47', from: '4', to: '7' },
    { id: 'e57', from: '5', to: '7' },
    { id: 'e58', from: '5', to: '8' },
    { id: 'e68', from: '6', to: '8' },
  ],
};

/** Băm chuỗi ổn định về [0, 1) (FNV-1a 32 bit). */
export function hashUnit(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 4294967296;
}

/**
 * Ánh xạ toạ độ VizNode (x 0..100, y 0..70) sang không gian 3D:
 * căn giữa theo khung bao, co về bề rộng `span`, thêm z ổn định theo id.
 */
export function layoutGraph(
  graph: VizGraph,
  span = 9,
  depth = 2.4,
): Map<string, Vec3> {
  const out = new Map<string, Vec3>();
  if (graph.nodes.length === 0) return out;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of graph.nodes) {
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x);
    minY = Math.min(minY, n.y);
    maxY = Math.max(maxY, n.y);
  }
  const extent = Math.max(maxX - minX, maxY - minY, 1);
  const k = span / extent;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  for (const n of graph.nodes) {
    const z = (hashUnit(n.id) - 0.5) * depth;
    out.set(n.id, [(n.x - cx) * k, -(n.y - cy) * k, z]);
  }
  return out;
}

export interface BfsResult {
  /** Khoảng cách (số cạnh) từ nguồn; đỉnh không tới được không có mặt. */
  dist: Map<string, number>;
  /** Cạnh cây BFS: id cạnh → [cha, con]. */
  tree: Map<string, [string, string]>;
  maxLayer: number;
}

/** BFS từ `source`, tôn trọng hướng cạnh nếu đồ thị có hướng. */
export function bfsLayers(graph: VizGraph, source: string): BfsResult {
  const adj = new Map<string, { to: string; edge: string }[]>();
  for (const n of graph.nodes) adj.set(n.id, []);
  for (const e of graph.edges) {
    adj.get(e.from)?.push({ to: e.to, edge: e.id });
    if (!graph.directed) adj.get(e.to)?.push({ to: e.from, edge: e.id });
  }
  const dist = new Map<string, number>();
  const tree = new Map<string, [string, string]>();
  if (!adj.has(source)) return { dist, tree, maxLayer: 0 };
  dist.set(source, 0);
  const queue: string[] = [source];
  let maxLayer = 0;
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    const du = dist.get(u) ?? 0;
    for (const { to, edge } of adj.get(u) ?? []) {
      if (dist.has(to)) continue;
      dist.set(to, du + 1);
      tree.set(edge, [u, to]);
      maxLayer = Math.max(maxLayer, du + 1);
      queue.push(to);
    }
  }
  return { dist, tree, maxLayer };
}
