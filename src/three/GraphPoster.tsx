import { useId, useMemo } from 'react';
import type { VizGraph } from '@/visualizer/types';

/** Số đo theo hệ viewBox 0..100 × 0..70 của VizGraph. */
const R = 4.2;
const PAD = 8;
const LABEL_FS = 3.6;
const WEIGHT_FS = 2.8;

/**
 * Ảnh tĩnh SVG của đồ thị, dùng làm khung giữ chỗ trước khi nạp cảnh 3D.
 *
 * Không phụ thuộc three; màu lấy từ token nên theo đúng giao diện sáng/tối.
 *
 * Parameters
 * ----------
 * graph : đồ thị của bài (đỉnh có toạ độ x ∈ [0, 100], y ∈ [0, 70]).
 */
export default function GraphPoster({ graph }: { graph: VizGraph }) {
  const markerId = `gp-arrow-${useId().replace(/:/g, '')}`;
  const pos = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const view = useMemo(() => {
    if (graph.nodes.length === 0) return '0 0 100 70';
    const xs = graph.nodes.map((n) => n.x);
    const ys = graph.nodes.map((n) => n.y);
    const x0 = Math.min(...xs) - PAD;
    const y0 = Math.min(...ys) - PAD;
    const w = Math.max(...xs) - Math.min(...xs) + 2 * PAD;
    const h = Math.max(...ys) - Math.min(...ys) + 2 * PAD;
    return `${x0} ${y0} ${w} ${h}`;
  }, [graph]);

  return (
    <svg
      className="graph-poster"
      viewBox={view}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Ảnh tĩnh của đồ thị: ${graph.nodes.length} đỉnh, ${graph.edges.length} cạnh${
        graph.directed ? ' có hướng' : ''
      }`}
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      {graph.directed && (
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="4"
            markerHeight="4"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill="var(--text-muted)" />
          </marker>
        </defs>
      )}
      <g stroke="var(--border-strong)" strokeWidth={0.6} strokeLinecap="round">
        {graph.edges.map((e) => {
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          // Rút ngắn hai đầu theo bán kính đỉnh để mũi tên không chui vào đỉnh.
          const ux = dx / len;
          const uy = dy / len;
          const x1 = a.x + ux * R;
          const y1 = a.y + uy * R;
          const x2 = b.x - ux * (R + (graph.directed ? 0.6 : 0));
          const y2 = b.y - uy * (R + (graph.directed ? 0.6 : 0));
          return (
            <g key={e.id}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={graph.directed ? 'var(--text-muted)' : undefined}
                markerEnd={graph.directed ? `url(#${markerId})` : undefined}
              />
              {e.weight !== undefined && (
                <text
                  x={(a.x + b.x) / 2 - uy * 2.4}
                  y={(a.y + b.y) / 2 + ux * 2.4}
                  fontSize={WEIGHT_FS}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="var(--text-muted)"
                  stroke="var(--bg)"
                  strokeWidth={0.8}
                  paintOrder="stroke"
                  fontFamily="var(--font-mono)"
                >
                  {e.weight}
                </text>
              )}
            </g>
          );
        })}
      </g>
      <g>
        {graph.nodes.map((n) => (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r={R} fill="var(--surface-2)" stroke="var(--accent)" strokeWidth={0.6} />
            <text
              x={n.x}
              y={n.y}
              fontSize={LABEL_FS}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--text)"
              fontFamily="var(--font-mono)"
              fontWeight={700}
            >
              {n.label ?? n.id}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
