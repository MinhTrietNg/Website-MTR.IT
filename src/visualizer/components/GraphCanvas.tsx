import { useEffect, useMemo, useRef, useState } from 'react';
import type { EdgeState, NodeState, VizEdge, VizGraph } from '../types';
import { GRAPH } from '../constants';

export interface GraphCanvasProps {
  graph: VizGraph;
  nodes: Record<string, NodeState>;
  edges: Record<string, EdgeState>;
  badges?: Record<string, string>;
}

// Số đo hệ viewBox dùng chung (constants.ts).
const {
  nodeR: R,
  weightFs: W_FS,
  badgeFs: B_FS,
  badgeH: B_H,
  charEm: CH,
  margin: MARGIN,
  curve: CURVE,
  labelMin: LABEL_MIN,
} = GRAPH;

/** Cỡ chữ tối thiểu trong đỉnh theo px thật, và trần theo đơn vị viewBox. */
const LABEL_PX_MIN = 11;
const LABEL_UNIT_MAX = 4.8;
/** Cỡ chữ nhãn phụ tối thiểu theo px thật, và mức nới tối đa so với B_FS. */
const BADGE_PX_MIN = 11;
export const BADGE_GROW_MAX = 1.8;
/** Bán kính vòng ngoài trừ bán kính đỉnh: khe 4/26 R cộng nửa nét 3/26 R. */
const RING_OFF = R * (5.5 / 26);
/** Đệm quanh hộp bao đỉnh + nhãn (8/26 bán kính: vẫn trùm nét vòng ngoài). */
const VIEW_PAD = R * (8 / 26);

const NODE_TEXT: Record<NodeState, string> = {
  default: 'chưa xét',
  active: 'đang xử lý',
  frontier: 'đang chờ',
  visited: 'đã thăm',
  done: 'xong',
  highlight: 'nổi bật',
  muted: 'mờ',
};

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface EdgeGeom {
  edge: VizEdge;
  path: string;
  /** Điểm trên cạnh tại tham số t (0..1). */
  at: (t: number) => [number, number];
  label?: Box & { text: string };
}

function overlap(a: Box, b: Box, pad = 0.4): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + pad;
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + pad;
  return w > 0 && h > 0 ? w * h : 0;
}

function circleHit(b: Box, cx: number, cy: number, r: number): number {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
  const d = Math.hypot(nx - cx, ny - cy);
  return d < r ? (r - d) * 10 : 0;
}

/** Số đoạn thẳng nhỏ của cạnh đi qua hộp (ước lượng mức đè lên cạnh). */
function edgeHits(b: Box, geoms: EdgeGeom[]): number {
  let hits = 0;
  for (const g of geoms) {
    for (let i = 1; i < 12; i++) {
      const [x, y] = g.at(i / 12);
      if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) hits++;
    }
  }
  return hits;
}

/**
 * Hình học cạnh + vị trí trọng số + vị trí nhãn phụ tính một lần cho cả
 * trace: vị trí nhãn không đổi giữa các bước nên mắt không phải dò lại.
 * Hàm thuần (không hook) để test duyệt trace kiểm chồng hộp.
 */
export function canvasLayout(graph: VizGraph, allBadges: Record<string, number>, bFs: number) {
  const pos = new Map(graph.nodes.map((n) => [n.id, n]));
  const pairs = new Set(graph.edges.map((e) => `${e.from}>${e.to}`));
  const geoms: EdgeGeom[] = [];
  for (const e of graph.edges) {
    const a = pos.get(e.from);
    const b = pos.get(e.to);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    // Cặp cạnh u→v và v→u: uốn cong mỗi cạnh về một phía để không chồng nhau.
    const bend = graph.directed && pairs.has(`${e.to}>${e.from}`) ? CURVE : 0;
    const nx = -uy;
    const ny = ux;
    const cx = (a.x + b.x) / 2 + nx * bend;
    const cy = (a.y + b.y) / 2 + ny * bend;
    const endGap = graph.directed ? R + 0.8 : R;
    let x1: number;
    let y1: number;
    let x2: number;
    let y2: number;
    if (bend) {
      const sa = Math.hypot(cx - a.x, cy - a.y);
      const sb = Math.hypot(cx - b.x, cy - b.y);
      x1 = a.x + ((cx - a.x) / sa) * R;
      y1 = a.y + ((cy - a.y) / sa) * R;
      x2 = b.x + ((cx - b.x) / sb) * endGap;
      y2 = b.y + ((cy - b.y) / sb) * endGap;
    } else {
      x1 = a.x + ux * R;
      y1 = a.y + uy * R;
      x2 = b.x - ux * endGap;
      y2 = b.y - uy * endGap;
    }
    const at = (t: number): [number, number] => {
      const s = 1 - t;
      return [
        s * s * a.x + 2 * s * t * cx + t * t * b.x,
        s * s * a.y + 2 * s * t * cy + t * t * b.y,
      ];
    };
    const path = bend
      ? `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`
      : `M${x1},${y1} L${x2},${y2}`;
    geoms.push({ edge: e, path, at });
  }

  const nodeHit = (box: Box, skip?: string[]) => {
    let s = 0;
    for (const n of graph.nodes) {
      if (skip?.includes(n.id)) continue;
      s += circleHit(box, n.x, n.y, R + 0.6);
    }
    return s;
  };

  // Trọng số: trượt dọc cạnh tới chỗ không đè đỉnh hoặc trọng số khác.
  const placed: Box[] = [];
  for (const g of geoms) {
    if (g.edge.weight === undefined) continue;
    const text = String(g.edge.weight);
    const w = Math.max(3.8, text.length * W_FS * CH + 1.8);
    const h = W_FS + 1.7;
    let best: Box | null = null;
    let bestScore = Infinity;
    for (const t of [0.5, 0.42, 0.58, 0.35, 0.65, 0.3, 0.7]) {
      const [x, y] = g.at(t);
      const box = { x: x - w / 2, y: y - h / 2, w, h };
      let score = nodeHit(box) * 4 + Math.abs(t - 0.5) * 2;
      for (const p of placed) score += overlap(box, p) * 6;
      if (score < bestScore) {
        bestScore = score;
        best = box;
      }
      if (score === 0) break;
    }
    if (best) {
      g.label = { ...best, text };
      placed.push(best);
    }
  }

  // Nhãn phụ: thử 8 hướng quanh đỉnh, chọn chỗ ít đè nhất (đỉnh, nhãn khác, cạnh).
  const xs = graph.nodes.map((n) => n.x);
  const ys = graph.nodes.map((n) => n.y);
  const minX = Math.min(...xs) - R - MARGIN;
  const maxX = Math.max(...xs) + R + MARGIN;
  const minY = Math.min(...ys) - R - MARGIN;
  const maxY = Math.max(...ys) + R + MARGIN;
  const badgeBoxes = new Map<string, Box>();
  const order = [...graph.nodes].sort((p, q) => p.y - q.y || p.x - q.x);
  for (const n of order) {
    const chars = allBadges[n.id];
    if (!chars) continue;
    const w = chars * bFs * CH + 1.8;
    const h = B_H * (bFs / B_FS);
    const d = R + 0.8;
    const cands: [number, number][] = [
      [n.x + d * 0.55, n.y - d - h * 0.35], // trên-phải
      [n.x - w / 2, n.y - d - h], // trên
      [n.x - d * 0.55 - w, n.y - d - h * 0.35], // trên-trái
      [n.x + d, n.y - h / 2], // phải
      [n.x - d - w, n.y - h / 2], // trái
      [n.x - w / 2, n.y + d], // dưới
      [n.x + d * 0.55, n.y + d * 0.35], // dưới-phải
      [n.x - d * 0.55 - w, n.y + d * 0.35], // dưới-trái
      // Dưới, hàng thứ hai: nhãn của các lá kề nhau rộng hơn khoảng cách lá thì xếp
      // so le hai hàng thay vì đè lên nhau (cây phân đoạn ở màn hẹp).
      [n.x - w / 2, n.y + d + h + 0.6],
    ];
    const STAGGER = cands.length - 1;
    let best: Box | null = null;
    let bestScore = Infinity;
    cands.forEach(([x, y], k) => {
      // Hàng so le chỉ dùng khi mọi chỗ khác đều đè nhãn hoặc đỉnh.
      if (k === STAGGER && bestScore < 5) return;
      const box = { x, y, w, h };
      let score = k * 0.05;
      score += nodeHit(box) * 5;
      for (const p of placed) score += overlap(box, p) * 8;
      for (const p of badgeBoxes.values()) score += overlap(box, p) * 8;
      score += edgeHits(box, geoms) * 0.6;
      // Hàng ngay dưới đỉnh được phép tràn lề như hàng so le, để nhãn lá ưu tiên
      // hàng thứ nhất và chỉ nhãn chồng mới xuống hàng thứ hai.
      const yMax = k === STAGGER || k === 5 ? maxY + 2 * h : maxY;
      if (x < minX || x + w > maxX || y < minY || y + h > yMax) score += 50;
      if (score < bestScore) {
        bestScore = score;
        best = box;
      }
    });
    if (best) badgeBoxes.set(n.id, best);
  }

  // Khung nhìn ôm sát đỉnh (kể cả vòng ngoài) + nhãn, đệm VIEW_PAD; cố định trong
  // cả trace. Lề MARGIN chỉ dùng để giới hạn chỗ đặt nhãn, không chiếm khung nhìn.
  const ext = R + RING_OFF + VIEW_PAD;
  let vx0 = Math.min(...xs) - ext;
  let vy0 = Math.min(...ys) - ext;
  let vx1 = Math.max(...xs) + ext;
  let vy1 = Math.max(...ys) + ext;
  for (const b of [...badgeBoxes.values(), ...placed]) {
    vx0 = Math.min(vx0, b.x - VIEW_PAD);
    vy0 = Math.min(vy0, b.y - VIEW_PAD);
    vx1 = Math.max(vx1, b.x + b.w + VIEW_PAD);
    vy1 = Math.max(vy1, b.y + b.h + VIEW_PAD);
  }
  const viewBox = `${vx0} ${vy0} ${vx1 - vx0} ${vy1 - vy0}`;
  return { pos, geoms, badgeBoxes, viewBox };
}

function useLayout(graph: VizGraph, allBadges: Record<string, number>, bFs: number) {
  return useMemo(() => canvasLayout(graph, allBadges, bFs), [graph, allBadges, bFs]);
}

/** Vẽ đồ thị bằng SVG co giãn, màu theo trạng thái từng bước. */
export default function GraphCanvas({
  graph,
  nodes,
  edges,
  badges,
  badgeChars,
}: GraphCanvasProps & {
  /** Độ dài nhãn phụ dài nhất của mỗi đỉnh qua cả trace (giữ vị trí ổn định). */
  badgeChars: Record<string, number>;
}) {
  // Cỡ chữ nhãn phụ (đơn vị viewBox): nới lên khi cảnh vẽ nhỏ để chữ thật không
  // dưới BADGE_PX_MIN. Hàm "cỡ cần" tăng theo cỡ hiện tại nên lặp hội tụ, không dao động.
  const [bFs, setBFs] = useState<number>(B_FS);
  const { geoms, badgeBoxes, viewBox } = useLayout(graph, badgeChars, bFs);
  // Tỉ lệ px thật / đơn vị viewBox, để chữ trong đỉnh không nhỏ hơn LABEL_PX_MIN.
  const svgRef = useRef<SVGSVGElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    if (scale <= 0) return;
    const want = Math.min(B_FS * BADGE_GROW_MAX, Math.max(B_FS, BADGE_PX_MIN / scale));
    setBFs((cur) => (Math.abs(want - cur) / cur > 0.04 ? want : cur));
  }, [scale]);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === 'undefined') return;
    const measure = () => setScale(svg.getScreenCTM()?.a ?? 0);
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    measure();
    return () => ro.disconnect();
  }, [viewBox]);
  const minFs = scale > 0 ? Math.min(LABEL_UNIT_MAX, LABEL_PX_MIN / scale) : 0;

  return (
    <svg
      ref={svgRef}
      className="viz-graph"
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Đồ thị ${graph.directed ? 'có hướng' : 'vô hướng'} gồm ${graph.nodes.length} đỉnh`}
    >
      <defs>
        {(['default', 'active', 'tree', 'rejected', 'highlight', 'muted'] as const).map((s) => (
          <marker
            key={s}
            id={`viz-arrow-${s}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M0,1 L10,5 L0,9 z" className={`viz-arrow viz-arrow--${s}`} />
          </marker>
        ))}
      </defs>

      <g className="viz-graph__edges">
        {geoms.map((g) => {
          const st = edges[g.edge.id] ?? 'default';
          return (
            <path
              key={g.edge.id}
              className={`viz-edge viz-edge--${st}`}
              d={g.path}
              markerEnd={graph.directed ? `url(#viz-arrow-${st})` : undefined}
            />
          );
        })}
      </g>

      <g className="viz-graph__nodes">
        {graph.nodes.map((n) => {
          const st = nodes[n.id] ?? 'default';
          const label = n.label ?? n.id;
          const badge = badges?.[n.id];
          // Chữ vừa hình tròn thì giữ tròn; nhãn dài thì đỉnh thành viên thuốc, chữ không nhỏ hơn 3.0.
          const fit = (2 * R - 1.6) / (label.length * CH);
          const want = Math.max(Math.min(3.6, fit), minFs);
          const pill = fit < Math.max(LABEL_MIN, want);
          const labelSize = pill ? Math.max(LABEL_MIN, want) : want;
          const pw = pill ? label.length * labelSize * CH + 2.4 : 0;
          return (
            <g
              key={n.id}
              className={`viz-node viz-node--${st}`}
              aria-label={`Đỉnh ${label}: ${NODE_TEXT[st]}${badge ? `, ${badge}` : ''}`}
            >
              {st === 'active' && !pill && <circle className="viz-node__pulse" cx={n.x} cy={n.y} r={R} />}
              {/* Vòng ngoài: ký hiệu phụ cho đỉnh đang xét / đang chờ (không chỉ dựa vào màu). */}
              {(st === 'active' || st === 'frontier') &&
                (pill ? (
                  <rect
                    className="viz-node__ring"
                    x={n.x - pw / 2 - RING_OFF}
                    y={n.y - R - RING_OFF}
                    width={pw + 2 * RING_OFF}
                    height={2 * (R + RING_OFF)}
                    rx={R + RING_OFF}
                  />
                ) : (
                  <circle className="viz-node__ring" cx={n.x} cy={n.y} r={R + RING_OFF} />
                ))}
              {pill ? (
                <rect className="viz-node__body" x={n.x - pw / 2} y={n.y - R} width={pw} height={2 * R} rx={R} />
              ) : (
                <circle className="viz-node__body" cx={n.x} cy={n.y} r={R} />
              )}
              <text
                className="viz-node__label"
                style={{ fontSize: `${labelSize}px` }}
                x={n.x}
                y={n.y}
                dominantBaseline="central"
                textAnchor="middle"
              >
                {label}
              </text>
              {/* Kết quả: huy hiệu ✓ nhỏ góc dưới phải (không chỉ dựa vào màu). */}
              {st === 'done' && (
                <g className="viz-node__check" aria-hidden="true">
                  <circle cx={n.x + (pill ? pw / 2 - R * 0.3 : R * 0.72)} cy={n.y + R * 0.72} r={R * 0.38} />
                  <path
                    d={`M${n.x + (pill ? pw / 2 - R * 0.3 : R * 0.72) - R * 0.17},${n.y + R * 0.72}
                      l${R * 0.12},${R * 0.13} l${R * 0.22},${-R * 0.26}`}
                  />
                </g>
              )}
            </g>
          );
        })}
      </g>

      {/* Lớp nhãn vẽ sau cùng để không bị cạnh hay đỉnh che. */}
      <g className="viz-graph__labels" aria-hidden="true">
        {/* Cạnh bị loại / bỏ qua: dấu × trong vòng tròn ở giữa cạnh (trừ khi giữa
            cạnh đã có ô trọng số). */}
        {geoms.map((g) => {
          if ((edges[g.edge.id] ?? 'default') !== 'rejected' || g.label) return null;
          const [x, y] = g.at(0.5);
          const k = R * 0.2;
          return (
            <g key={`x-${g.edge.id}`} className="viz-edge__cross">
              <circle cx={x} cy={y} r={R * 0.38} />
              <path d={`M${x - k},${y - k} L${x + k},${y + k} M${x + k},${y - k} L${x - k},${y + k}`} />
            </g>
          );
        })}
        {geoms.map((g) => {
          if (!g.label) return null;
          const st = edges[g.edge.id] ?? 'default';
          const b = g.label;
          return (
            <g key={g.edge.id} className={`viz-weight viz-weight--${st}`}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={1.2} />
              <text x={b.x + b.w / 2} y={b.y + b.h / 2} dominantBaseline="central" textAnchor="middle">
                {b.text}
              </text>
            </g>
          );
        })}
        {graph.nodes.map((n) => {
          const badge = badges?.[n.id];
          const b = badgeBoxes.get(n.id);
          if (!badge || !b) return null;
          return (
            <g key={n.id} className="viz-badge">
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={1} />
              <text
                x={b.x + b.w / 2}
                y={b.y + b.h / 2}
                style={{ fontSize: `${bFs}px` }}
                dominantBaseline="central"
                textAnchor="middle"
              >
                {badge}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
