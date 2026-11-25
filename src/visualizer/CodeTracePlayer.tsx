import { useCallback, useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { loadVisualization } from './registry';
import type { AlgorithmVisualization, TraceStep } from './types';
import CodePanel from './components/CodePanel';
import GraphCanvas from './components/GraphCanvas';
import StructurePanel from './components/StructurePanel';
import Controls from './components/Controls';
import type { Speed } from './components/Controls';
import Legend from './components/Legend';
import './components/visualizer.css';

export interface CodeTracePlayerProps {
  /** Topic id; phải có file tương ứng trong `algorithms/`. */
  topicId: string;
}

type LoadState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; message: string }
  | { status: 'ready'; viz: AlgorithmVisualization };

/** Thời gian mỗi bước ở tốc độ 1× (ms). */
const BASE_DELAY = 1100;

function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export default function CodeTracePlayer({ topicId }: CodeTracePlayerProps) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    setLoad({ status: 'loading' });
    loadVisualization(topicId)
      .then((viz) => {
        if (alive) setLoad(viz ? { status: 'ready', viz } : { status: 'missing' });
      })
      .catch((err: unknown) => {
        if (alive) {
          setLoad({ status: 'error', message: err instanceof Error ? err.message : String(err) });
        }
      });
    return () => {
      alive = false;
    };
  }, [topicId]);

  if (load.status === 'loading') {
    return (
      <div className="viz-player viz-player--state" role="status" aria-live="polite">
        <span className="viz-spinner" aria-hidden="true" />
        Đang tải mô phỏng...
      </div>
    );
  }
  if (load.status === 'missing') {
    return (
      <div className="viz-player viz-player--state" role="status">
        Chủ đề này chưa có mô phỏng code từng bước.
      </div>
    );
  }
  if (load.status === 'error') {
    return (
      <div className="viz-player viz-player--state" role="alert">
        Không tải được mô phỏng: {load.message}
      </div>
    );
  }
  return <Player key={load.viz.id} viz={load.viz} />;
}

function Player({ viz }: { viz: AlgorithmVisualization }) {
  const trace = useMemo<TraceStep[] | Error>(() => {
    try {
      return viz.buildTrace();
    } catch (err) {
      return err instanceof Error ? err : new Error(String(err));
    }
  }, [viz]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const reducedMotion = usePrefersReducedMotion();

  const total = Array.isArray(trace) ? trace.length : 0;
  const last = total - 1;

  // Tự chạy bước tiếp theo khi đang phát; dừng ở bước cuối.
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setIndex((i) => Math.min(i + 1, last)), BASE_DELAY / speed);
    return () => window.clearTimeout(t);
  }, [playing, index, last, speed]);

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (index >= last) setIndex(0);
    setPlaying(true);
  }, [playing, index, last]);
  const prev = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.max(0, i - 1));
  }, []);
  const next = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.min(last, i + 1));
  }, [last]);
  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);
  const seek = useCallback((i: number) => {
    setPlaying(false);
    setIndex(i);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const tag = (e.target as HTMLElement).tagName;
    const native = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    const onButton = tag === 'BUTTON';
    if (e.key === ' ' && !native && !onButton) {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowLeft' && !native) {
      e.preventDefault();
      prev();
    } else if (e.key === 'ArrowRight' && !native) {
      e.preventDefault();
      next();
    } else if (e.key === 'Home' && !native) {
      e.preventDefault();
      reset();
    }
  };

  if (!Array.isArray(trace)) {
    return (
      <div className="viz-player viz-player--state" role="alert">
        Lỗi khi sinh các bước mô phỏng: {trace.message}
      </div>
    );
  }
  if (total === 0) {
    return (
      <div className="viz-player viz-player--state" role="status">
        Mô phỏng này chưa có bước nào.
      </div>
    );
  }

  const step = trace[Math.min(index, last)];

  return (
    <div
      className={`viz-player${reducedMotion ? ' viz-player--still' : ''}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      role="region"
      aria-label={`Mô phỏng ${viz.title}. Phím cách: phát hoặc dừng, mũi tên trái/phải: lùi/tới, Home: về đầu.`}
    >
      <header className="viz-player__head">
        <h3 className="viz-player__title">{viz.title}</h3>
        <Legend items={viz.legend} />
      </header>

      <div className="viz-player__grid">
        <div className="viz-player__code">
          <CodePanel code={viz.code} line={step.line} reducedMotion={reducedMotion} />
        </div>
        <div className="viz-player__graph">
          <GraphCanvas graph={viz.graph} nodes={step.nodes} edges={step.edges} badges={step.badges} />
        </div>
        <div className="viz-player__desc" aria-live="polite" aria-atomic="true">
          <span className="viz-player__step">Bước {index + 1}</span>
          <p>{step.description}</p>
        </div>
        <div className="viz-player__structs">
          <StructurePanel structures={step.structures} variables={step.variables} />
        </div>
        <div className="viz-player__controls">
          <Controls
            index={index}
            total={total}
            playing={playing}
            speed={speed}
            onTogglePlay={togglePlay}
            onPrev={prev}
            onNext={next}
            onReset={reset}
            onSeek={seek}
            onSpeed={setSpeed}
          />
        </div>
      </div>
    </div>
  );
}
