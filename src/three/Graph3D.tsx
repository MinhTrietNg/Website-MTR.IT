import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import type { VizGraph } from '@/visualizer/types';
import { SAMPLE_GRAPH } from './graphLayout';
import SceneBoundary from './SceneBoundary';
import {
  hasWebGL,
  readScenePalette,
  useInView,
  usePrefersReducedMotion,
} from './sceneEnv';
import './Graph3D.css';

// three.js chỉ được tải khi khung 3D thực sự hiển thị.
const Graph3DScene = lazy(() => import('./Graph3DScene'));

export interface Graph3DProps {
  /** Đồ thị cần dựng 3D; bỏ trống thì dùng đồ thị mẫu. */
  graph?: VizGraph;
  /** Chiều cao khung, px. */
  height?: number;
}

/** Phương án dự phòng khi không có WebGL: vẽ phẳng bằng SVG. */
function FlatGraph({ graph }: { graph: VizGraph }) {
  const pos = new Map(graph.nodes.map((n) => [n.id, n]));
  return (
    <svg
      className="g3d-flat"
      viewBox="-6 -6 112 82"
      role="img"
      aria-label="Sơ đồ đồ thị (bản phẳng)"
    >
      {graph.edges.map((e) => {
        const a = pos.get(e.from);
        const b = pos.get(e.to);
        if (!a || !b) return null;
        return (
          <line
            key={e.id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            className="g3d-flat-edge"
          />
        );
      })}
      {graph.nodes.map((n) => (
        <g key={n.id} transform={`translate(${n.x} ${n.y})`}>
          <circle r={4.2} className="g3d-flat-node" />
          <text className="g3d-flat-label" dy="0.35em">
            {n.label ?? n.id}
          </text>
        </g>
      ))}
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3.5" y="2.8" width="3" height="10.4" rx="0.8" fill="currentColor" />
      <rect x="9.5" y="2.8" width="3" height="10.4" rx="0.8" fill="currentColor" />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3 2.5v2.8h2.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Mô hình 3D của một đồ thị: xoay bằng chuột, tự phát đoạn minh hoạ BFS
 * từ đỉnh đầu tiên theo từng lớp và lặp lại.
 */
export default function Graph3D({ graph, height = 320 }: Graph3DProps) {
  const g = graph ?? SAMPLE_GRAPH;
  const reduced = usePrefersReducedMotion();
  const [webgl] = useState(() => hasWebGL());
  const [playing, setPlaying] = useState(() => !reduced);
  const [resetKey, setResetKey] = useState(0);
  const [step, setStep] = useState<{ step: number; max: number }>({
    step: 0,
    max: 0,
  });
  const frameRef = useRef<HTMLDivElement>(null);
  const inView = useInView(frameRef);
  const palette = useMemo(() => (webgl ? readScenePalette() : null), [webgl]);

  const onStep = useCallback((s: number, max: number) => {
    setStep((prev) =>
      prev.step === s && prev.max === max ? prev : { step: s, max },
    );
  }, []);

  const frameloop = !inView ? 'never' : playing ? 'always' : 'demand';
  const done = step.step > step.max;
  const src = g.nodes[0];
  const srcLabel = src ? (src.label ?? src.id) : '';
  const status = done
    ? `Đã lan hết từ đỉnh ${srcLabel}`
    : `Lan theo lớp từ đỉnh ${srcLabel} · ${step.step} / ${step.max}`;
  const flat = (
    <div className="g3d-fallback">
      <FlatGraph graph={g} />
      <p className="g3d-fallback-note">
        Trình duyệt không hỗ trợ WebGL, đang hiển thị bản phẳng.
      </p>
    </div>
  );

  return (
    <figure className="g3d-root" style={{ height }}>
      <div ref={frameRef} className="g3d-stage">
        {webgl && palette ? (
          <SceneBoundary fallback={flat}>
            <Suspense
              fallback={
                <div className="g3d-loading" role="status">
                  Đang tải mô hình 3D…
                </div>
              }
            >
              <Graph3DScene
                graph={g}
                palette={palette}
                playing={playing}
                reduced={reduced}
                frameloop={frameloop}
                resetKey={resetKey}
                onStep={onStep}
              />
            </Suspense>
          </SceneBoundary>
        ) : (
          flat
        )}
      </div>

      {webgl && (
        <figcaption className="g3d-bar">
          <div className="g3d-controls">
            <button
              type="button"
              className="g3d-btn"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              aria-label={playing ? 'Tạm dừng' : 'Phát'}
              title={playing ? 'Tạm dừng' : 'Phát'}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button
              type="button"
              className="g3d-btn"
              onClick={() => {
                setResetKey((k) => k + 1);
                setPlaying(true);
              }}
              aria-label="Phát lại từ đầu"
              title="Phát lại từ đầu"
            >
              <ReplayIcon />
            </button>
            <span className="g3d-status" aria-live="polite">
              {status}
            </span>
          </div>
          <ul className="g3d-legend" aria-label="Chú giải">
            <li>
              <i className="g3d-dot g3d-dot--active" />
              Đang xét
            </li>
            <li>
              <i className="g3d-dot g3d-dot--visited" />
              Đã thăm
            </li>
            <li>
              <i className="g3d-dot g3d-dot--done" />
              Xong
            </li>
          </ul>
        </figcaption>
      )}
      {webgl && <span className="g3d-hint">Kéo để xoay</span>}
    </figure>
  );
}
