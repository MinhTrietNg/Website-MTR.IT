import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VizGraph } from '@/visualizer/types';
import type { CameraApi } from './Graph3DScene';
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
  /** 'bfs': phát minh hoạ lan theo lớp từ đỉnh đầu; 'none' (mặc định): cảnh tĩnh. */
  animate?: 'bfs' | 'none';
  /** Dòng trạng thái dưới cảnh; bỏ trống thì ghi trung tính. */
  caption?: string;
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

export function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function MinusIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function ResetViewIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8" cy="8" r="1.7" fill="currentColor" />
    </svg>
  );
}

/**
 * Mô hình 3D của một đồ thị: xoay bằng chuột, tự phát đoạn minh hoạ BFS
 * từ đỉnh đầu tiên theo từng lớp và lặp lại.
 */
export default function Graph3D({ graph, height = 320, caption, animate = 'none' }: Graph3DProps) {
  const g = graph ?? SAMPLE_GRAPH;
  const bfs = animate === 'bfs';
  const reduced = usePrefersReducedMotion();
  const [webgl] = useState(() => hasWebGL());
  const [playing, setPlaying] = useState(() => bfs && !reduced);
  const [resetKey, setResetKey] = useState(0);
  const [step, setStep] = useState<{ step: number; max: number }>({
    step: 0,
    max: 0,
  });
  const frameRef = useRef<HTMLDivElement>(null);
  const cameraApi = useRef<CameraApi | null>(null);
  const inView = useInView(frameRef);

  // Cuộn chuột thường để trang cuộn; chỉ Ctrl/⌘ + cuộn (hoặc chụm trackpad) mới zoom.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        cameraApi.current?.touch();
      } else {
        e.stopPropagation();
      }
    };
    el.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return () => el.removeEventListener('wheel', onWheel, { capture: true });
  }, []);
  const palette = useMemo(() => (webgl ? readScenePalette() : null), [webgl]);

  const onStep = useCallback((s: number, max: number) => {
    setStep((prev) =>
      prev.step === s && prev.max === max ? prev : { step: s, max },
    );
  }, []);

  const frameloop = !inView ? 'never' : playing ? 'always' : 'demand';
  // Trạng thái trung tính; trang có thể truyền caption đúng nội dung bài.
  const status = caption ?? 'Đồ thị dùng trong mô phỏng — kéo để xoay';
  void step;
  const flat = (
    <div className="g3d-fallback">
      <FlatGraph graph={g} />
      <p className="g3d-fallback-note">
        Trình duyệt không hỗ trợ WebGL, đang hiển thị bản phẳng.
      </p>
    </div>
  );

  return (
    <figure
      className="g3d-root"
      style={{ height }}
      data-kind="graph"
      data-frameloop={webgl ? frameloop : 'never'}
    >
      <div
        ref={frameRef}
        className="g3d-stage"
        onDoubleClick={() => cameraApi.current?.reset()}
        onPointerDown={() => cameraApi.current?.touch()}
      >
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
                cameraApi={cameraApi}
                animateBfs={bfs}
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
            {bfs && (
              <>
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
              </>
            )}
            <span className="g3d-status" aria-live="polite">
              {status}
              <span className="g3d-hint"> · Kéo để xoay, Ctrl + cuộn để phóng to</span>
            </span>
          </div>
          <div className="g3d-controls g3d-view" role="group" aria-label="Góc nhìn">
            <button
              type="button"
              className="g3d-btn"
              onClick={() => cameraApi.current?.zoom(1 / 1.2)}
              aria-label="Phóng to"
              title="Phóng to (hoặc Ctrl + cuộn)"
            >
              <PlusIcon />
            </button>
            <button
              type="button"
              className="g3d-btn"
              onClick={() => cameraApi.current?.zoom(1.2)}
              aria-label="Thu nhỏ"
              title="Thu nhỏ (hoặc Ctrl + cuộn)"
            >
              <MinusIcon />
            </button>
            <button
              type="button"
              className="g3d-btn"
              onClick={() => cameraApi.current?.reset()}
              aria-label="Đặt lại góc nhìn"
              title="Đặt lại góc nhìn (nhấp đúp vào cảnh)"
            >
              <ResetViewIcon />
            </button>
          </div>
          {bfs && (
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
          )}
        </figcaption>
      )}
    </figure>
  );
}
