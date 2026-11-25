import type { Roadmap, TopicMeta } from '@/content/types';
import { groupByStage, indexTopics, validPrereqs, type StageGroup } from './model';

/** Tính toạ độ sơ đồ cây từ dữ liệu (stage, order, prerequisites). */

export const NODE_W = 200;
export const NODE_H = 106;
const GAP_X = 16;
const ROW_GAP = 56;
const STAGE_HEAD = 52;
const STAGE_GAP = 28;

export interface LaidNode {
  topic: TopicMeta;
  x: number;
  y: number;
  /** Chỉ số hàng toàn cục, dùng cho điều hướng phím mũi tên. */
  row: number;
  /** Chỉ số stage (0-based). */
  stage: number;
}

export interface LaidStage {
  group: StageGroup;
  y: number;
  height: number;
}

export interface LaidEdge {
  from: string;
  to: string;
  d: string;
  /**
   * near: cùng stage hoặc stage liền kề và không cắt qua thẻ khác (luôn vẽ);
   * far: chỉ hiện khi trỏ/chọn một trong hai đầu.
   */
  kind: 'near' | 'far';
}

export interface TreeLayout {
  nodes: LaidNode[];
  stages: LaidStage[];
  edges: LaidEdge[];
  /** Tiên quyết nối bằng cạnh far, theo id chủ đề đích. */
  farPrereqs: Map<string, string[]>;
  width: number;
  height: number;
}

function centerX(n: LaidNode): number {
  return n.x + NODE_W / 2;
}

export function computeLayout(roadmap: Roadmap, available: number): TreeLayout {
  const byId = indexTopics(roadmap);
  const groups = groupByStage(roadmap);
  const width = Math.max(available, NODE_W);
  const cols = Math.max(1, Math.floor((width + GAP_X) / (NODE_W + GAP_X)));

  const placed = new Map<string, LaidNode>();
  const nodes: LaidNode[] = [];
  const stages: LaidStage[] = [];
  let y = 0;
  let row = 0;

  for (const [stageIdx, group] of groups.entries()) {
    const stageTop = y;
    y += STAGE_HEAD;

    // Gom theo độ sâu; trong mỗi tầng sắp theo trọng tâm hoành độ của cha
    // để giảm cạnh cắt nhau.
    const levels = new Map<number, TopicMeta[]>();
    for (const t of group.topics) {
      const d = group.depth.get(t.id) ?? 0;
      levels.set(d, [...(levels.get(d) ?? []), t]);
    }
    const levelKeys = [...levels.keys()].sort((a, b) => a - b);

    for (const lv of levelKeys) {
      const list = levels.get(lv) ?? [];
      const keyed = list.map((t) => {
        const xs = validPrereqs(t, byId)
          .map((p) => placed.get(p))
          .filter((n): n is LaidNode => n !== undefined)
          .map(centerX);
        const bary = xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : NaN;
        return { t, bary };
      });
      keyed.sort((a, b) => {
        const an = Number.isNaN(a.bary);
        const bn = Number.isNaN(b.bary);
        if (an !== bn) return an ? 1 : -1;
        return (an ? 0 : a.bary - b.bary) || a.t.order - b.t.order;
      });

      for (let i = 0; i < keyed.length; i += cols) {
        const chunk = keyed.slice(i, i + cols);
        const rowW = chunk.length * NODE_W + (chunk.length - 1) * GAP_X;
        let x = Math.round((width - rowW) / 2);
        for (const { t } of chunk) {
          const n: LaidNode = { topic: t, x, y, row, stage: stageIdx };
          placed.set(t.id, n);
          nodes.push(n);
          x += NODE_W + GAP_X;
        }
        y += NODE_H + ROW_GAP;
        row += 1;
      }
    }
    y -= ROW_GAP;
    stages.push({ group, y: stageTop, height: y - stageTop });
    y += STAGE_GAP;
  }

  const edges: LaidEdge[] = [];
  const farPrereqs = new Map<string, string[]>();
  for (const n of nodes) {
    for (const p of validPrereqs(n.topic, byId)) {
      const src = placed.get(p);
      if (!src) continue;
      const near =
        n.y > src.y && n.stage - src.stage <= 1 && !hitsOtherNode(src, n, nodes);
      edges.push({ from: p, to: n.topic.id, d: edgePath(src, n), kind: near ? 'near' : 'far' });
      if (!near) farPrereqs.set(n.topic.id, [...(farPrereqs.get(n.topic.id) ?? []), p]);
    }
  }

  return {
    nodes,
    stages,
    edges,
    farPrereqs,
    width,
    height: Math.max(0, y - STAGE_GAP),
  };
}

/** Đường cong Bézier từ đáy nút cha tới đỉnh nút con. */
function edgePath(a: LaidNode, b: LaidNode): string {
  if (b.y > a.y) {
    const x1 = centerX(a);
    const y1 = a.y + NODE_H;
    const x2 = centerX(b);
    const y2 = b.y;
    // Hai điểm điều khiển cùng nằm giữa khe, luôn trong [y1 + 8, y2 - 8].
    const my = (y1 + y2) / 2;
    return `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`;
  }
  // Dữ liệu bất thường (con không nằm dưới cha): nối cạnh bên.
  const right = b.x >= a.x;
  const x1 = right ? a.x + NODE_W : a.x;
  const x2 = right ? b.x : b.x + NODE_W;
  const y1 = a.y + NODE_H / 2;
  const y2 = b.y + NODE_H / 2;
  const dx = Math.max(20, Math.abs(x2 - x1) / 2) * (right ? 1 : -1);
  return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
}

/** Điểm tại tham số t trên đường Bézier của cạnh đi xuống a -> b. */
function bezierAt(a: LaidNode, b: LaidNode, t: number): [number, number] {
  const x1 = centerX(a);
  const y1 = a.y + NODE_H;
  const x2 = centerX(b);
  const y2 = b.y;
  const my = (y1 + y2) / 2;
  const u = 1 - t;
  const x = (u * u * u + 3 * u * u * t) * x1 + (3 * u * t * t + t * t * t) * x2;
  const y = u * u * u * y1 + (3 * u * u * t + 3 * u * t * t) * my + t * t * t * y2;
  return [x, y];
}

/** Cạnh a -> b có đi xuyên qua thẻ nào khác (nới 6px) không. */
function hitsOtherNode(a: LaidNode, b: LaidNode, nodes: LaidNode[]): boolean {
  const pad = 6;
  for (let i = 1; i < 48; i++) {
    const [x, y] = bezierAt(a, b, i / 48);
    for (const n of nodes) {
      if (n === a || n === b) continue;
      const inX = x > n.x - pad && x < n.x + NODE_W + pad;
      const inY = y > n.y - pad && y < n.y + NODE_H + pad;
      if (inX && inY) return true;
    }
  }
  return false;
}
