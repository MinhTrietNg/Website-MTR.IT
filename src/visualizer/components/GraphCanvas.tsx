import type { EdgeState, NodeState, VizGraph } from '../types';

export interface GraphCanvasProps {
  graph: VizGraph;
  nodes: Record<string, NodeState>;
  edges: Record<string, EdgeState>;
  badges?: Record<string, string>;
}

const R = 4.4; // bán kính đỉnh trong hệ viewBox

const NODE_TEXT: Record<NodeState, string> = {
  default: 'chưa xét',
  active: 'đang xử lý',
  frontier: 'đang chờ',
  visited: 'đã thăm',
  done: 'xong',
  highlight: 'nổi bật',
  muted: 'mờ',
};

/** Vẽ đồ thị bằng SVG co giãn, màu theo trạng thái từng bước. */
export default function GraphCanvas({ graph, nodes, edges, badges }: GraphCanvasProps) {
  const pos = new Map(graph.nodes.map((n) => [n.id, n]));

  return (
    <svg
      className="viz-graph"
      viewBox="0 0 100 70"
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
        {graph.edges.map((e) => {
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          const st = edges[e.id] ?? 'default';
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          // Đầu mũi tên dừng ở viền đỉnh đích.
          const endGap = graph.directed ? R + 0.8 : R;
          const x1 = a.x + ux * R;
          const y1 = a.y + uy * R;
          const x2 = b.x - ux * endGap;
          const y2 = b.y - uy * endGap;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const wText = e.weight !== undefined ? String(e.weight) : '';
          const wW = Math.max(3.6, wText.length * 1.9 + 1.6);
          return (
            <g key={e.id} className={`viz-edge viz-edge--${st}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                markerEnd={graph.directed ? `url(#viz-arrow-${st})` : undefined}
              />
              {wText && (
                <g className="viz-edge__weight">
                  <rect x={mx - wW / 2} y={my - 2.3} width={wW} height={4.6} rx={1.2} />
                  <text x={mx} y={my} dominantBaseline="central" textAnchor="middle">
                    {wText}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>

      <g className="viz-graph__nodes">
        {graph.nodes.map((n) => {
          const st = nodes[n.id] ?? 'default';
          const label = n.label ?? n.id;
          const badge = badges?.[n.id];
          const bW = badge ? badge.length * 1.5 + 1.8 : 0;
          // Nhãn dài hơn 2 ký tự thu nhỏ để không tràn hình tròn.
          const labelSize = label.length <= 2 ? 3.6 : Math.max(2.2, 7.2 / label.length);
          // Nhãn phụ đặt phía trên, nếu sát mép trên thì đặt phía dưới.
          const bY = n.y - R - 4.2 < 0.5 ? n.y + R + 1 : n.y - R - 4.2;
          const bX = Math.min(Math.max(n.x - bW / 2, 0.5), 99.5 - bW);
          return (
            <g
              key={n.id}
              className={`viz-node viz-node--${st}`}
              aria-label={`Đỉnh ${label}: ${NODE_TEXT[st]}${badge ? `, ${badge}` : ''}`}
            >
              {st === 'active' && <circle className="viz-node__pulse" cx={n.x} cy={n.y} r={R} />}
              <circle className="viz-node__body" cx={n.x} cy={n.y} r={R} />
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
              {badge && (
                <g className="viz-node__badge">
                  <rect x={bX} y={bY} width={bW} height={3.6} rx={1} />
                  <text x={bX + bW / 2} y={bY + 1.8} dominantBaseline="central" textAnchor="middle">
                    {badge}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
