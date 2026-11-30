import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { loadVisualization } from '@/visualizer/registry';
import type { TraceStep } from '@/visualizer/types';
import type { BoardFrame } from './Board3DScene';
import type { CameraApi } from './Graph3DScene';
import SceneBoundary from './SceneBoundary';
import { MinusIcon, PlusIcon, ResetViewIcon } from './Graph3D';
import { hasWebGL, readScenePalette, useInView, usePrefersReducedMotion, useThemeVersion } from './sceneEnv';
import './Graph3D.css';

// three.js chỉ được tải khi khung 3D thực sự hiển thị.
const Board3DScene = lazy(() => import('./Board3DScene'));

export interface Board3DProps {
  /** Topic id có mô phỏng dạng bảng trong `src/visualizer/algorithms/`. */
  topicId: string;
  /** Chiều cao khung, px. */
  height?: number;
}

type Load =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'ready'; frames: BoardFrame[]; title: string };

/** Lấy hàng đầu tiên của board ở mỗi bước, bỏ các bước trùng nhau liên tiếp. */
/** Chọn hàng có nhiều lần đổi trạng thái/giá trị nhất qua trace (hàng "chính" của bảng). */
function pickRow(steps: TraceStep[]): number {
  const changes: number[] = [];
  const prev: string[] = [];
  for (const s of steps) {
    s.board?.rows.forEach((r, ri) => {
      const key = r.cells.map((c) => `${c.value}|${c.state ?? ''}`).join(',');
      if (prev[ri] !== undefined && prev[ri] !== key) changes[ri] = (changes[ri] ?? 0) + 1;
      prev[ri] = key;
    });
  }
  let best = 0;
  changes.forEach((c, i) => {
    if (c > (changes[best] ?? 0)) best = i;
  });
  return best;
}

function framesOf(steps: TraceStep[]): BoardFrame[] {
  const out: BoardFrame[] = [];
  let last = '';
  const ri = pickRow(steps);
  for (const s of steps) {
    const row = s.board?.rows[ri];
    if (!row) continue;
    const f: BoardFrame = {
      values: row.cells.map((c) => c.value),
      states: row.cells.map((c) => c.state ?? 'default'),
    };
    const key = JSON.stringify(f);
    if (key !== last) out.push(f);
    last = key;
  }
  return out;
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

/** Mô hình 3D cho chủ đề dạng mảng/bảng: cột cao theo giá trị, phát lại theo trace. */
export default function Board3D({ topicId, height = 320 }: Board3DProps) {
  const reduced = usePrefersReducedMotion();
  const [webgl] = useState(() => hasWebGL());
  const [playing, setPlaying] = useState(() => !reduced);
  const [frame, setFrame] = useState(0);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const frameRef = useRef<HTMLDivElement>(null);
  const cameraApi = useRef<CameraApi | null>(null);
  const inView = useInView(frameRef);
  // Đọc lại token mỗi khi chế độ sáng/tối đổi.
  const themeVersion = useThemeVersion();
  const palette = useMemo(
    () => (webgl ? readScenePalette() : null),
    // themeVersion chỉ dùng để kích hoạt đọc lại.
    [webgl, themeVersion],
  );

  useEffect(() => {
    let alive = true;
    setLoad({ status: 'loading' });
    loadVisualization(topicId)
      .then((viz) => {
        if (!alive) return;
        if (!viz) {
          setLoad({ status: 'empty' });
          return;
        }
        const frames = framesOf(viz.buildTrace());
        setLoad(frames.length > 0 ? { status: 'ready', frames, title: viz.title } : { status: 'empty' });
      })
      .catch(() => {
        if (alive) setLoad({ status: 'empty' });
      });
    return () => {
      alive = false;
    };
  }, [topicId]);

  // Cuộn chuột thường để trang cuộn; chỉ Ctrl/⌘ + cuộn mới zoom.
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

  const frameloop = !inView ? 'never' : playing ? 'always' : 'demand';
  const count = load.status === 'ready' ? load.frames.length : 0;
  const status =
    load.status === 'ready'
      ? `Mô hình cột của mô phỏng · trạng thái ${Math.min(frame + 1, count)}/${count}`
      : load.status === 'loading'
        ? 'Đang tải dữ liệu…'
        : 'Chủ đề này chưa có dữ liệu mảng để dựng 3D.';

  return (
    <figure
      className="g3d-root"
      style={{ height }}
      data-kind="board"
      data-frameloop={webgl && load.status === 'ready' ? frameloop : 'never'}
    >
      <div
        ref={frameRef}
        className="g3d-stage"
        onDoubleClick={() => cameraApi.current?.reset()}
        onPointerDown={() => cameraApi.current?.touch()}
        role="img"
        aria-label={load.status === 'ready' ? `Mô hình cột 3D: ${load.title}` : 'Mô hình cột 3D'}
      >
        {webgl && palette && load.status === 'ready' ? (
          <SceneBoundary fallback={<div className="g3d-fallback">Không dựng được cảnh 3D.</div>}>
            <Suspense fallback={<div className="g3d-loading" role="status">Đang tải mô hình 3D…</div>}>
              <Board3DScene
                frames={load.frames}
                palette={palette}
                playing={playing}
                reduced={reduced}
                frameloop={frameloop}
                cameraApi={cameraApi}
                frame={frame}
                onFrame={setFrame}
              />
            </Suspense>
          </SceneBoundary>
        ) : (
          <div className="g3d-fallback">
            {webgl ? status : 'Trình duyệt không hỗ trợ WebGL.'}
          </div>
        )}
      </div>
      {webgl && load.status === 'ready' && (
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
            <span className="g3d-status" aria-live="off">
              {status}
              <span className="g3d-hint"> · Kéo để xoay, Ctrl + cuộn để phóng to</span>
            </span>
          </div>
          <div className="g3d-controls g3d-view" role="group" aria-label="Góc nhìn">
            <button type="button" className="g3d-btn" onClick={() => cameraApi.current?.zoom(1 / 1.2)} aria-label="Phóng to" title="Phóng to (hoặc Ctrl + cuộn)">
              <PlusIcon />
            </button>
            <button type="button" className="g3d-btn" onClick={() => cameraApi.current?.zoom(1.2)} aria-label="Thu nhỏ" title="Thu nhỏ (hoặc Ctrl + cuộn)">
              <MinusIcon />
            </button>
            <button type="button" className="g3d-btn" onClick={() => cameraApi.current?.reset()} aria-label="Đặt lại góc nhìn" title="Đặt lại góc nhìn (nhấp đúp vào cảnh)">
              <ResetViewIcon />
            </button>
          </div>
        </figcaption>
      )}
    </figure>
  );
}
