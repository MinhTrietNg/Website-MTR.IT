import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import GraphPoster from '@/three/GraphPoster';
import { loadVisualization } from '@/visualizer/registry';
import type { VizGraph } from '@/visualizer/types';
import './TopicModel3D.css';

const Graph3D = lazy(() => import('@/three/Graph3D'));
const Board3D = lazy(() => import('@/three/Board3D'));

/** Chỉ các bài BFS mới phát sóng lan theo lớp; bài khác là cảnh tĩnh. */
const BFS_TOPICS = new Set(['bfs', 'shortest-path-unweighted', 'bfs-01']);

type Model =
  | { key: string; kind: 'graph'; graph: VizGraph }
  | { key: string; kind: 'board' }
  | { key: string; kind: 'none' };

interface TopicModel3DProps {
  topicId: string;
  /** Chiều cao khung 3D (px). */
  height: number;
  /** Dòng trạng thái dưới mô hình đồ thị. */
  caption?: string;
}

/** Mô hình 3D của chủ đề: đồ thị cho mô phỏng đồ thị, bảng cho mô phỏng dạng bảng. */
export default function TopicModel3D({ topicId, height, caption }: TopicModel3DProps) {
  const [model, setModel] = useState<Model>();

  useEffect(() => {
    let alive = true;
    loadVisualization(topicId)
      .then((v) => {
        if (!alive) return;
        if (!v) setModel({ key: topicId, kind: 'none' });
        else if (v.stage === 'board') setModel({ key: topicId, kind: 'board' });
        else setModel({ key: topicId, kind: 'graph', graph: v.graph });
      })
      .catch(() => alive && setModel({ key: topicId, kind: 'none' }));
    return () => {
      alive = false;
    };
  }, [topicId]);

  // Nạp three.js lười: chỉ khi khung tới gần khung nhìn (giữ chỗ cùng kích thước).
  const figRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = figRef.current;
    if (near || !el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  const current = model?.key === topicId ? model : undefined;
  if (current?.kind === 'none') return null;

  // Khung giữ chỗ cùng chiều cao; bài đồ thị hiện ảnh tĩnh (không cần three) trong lúc chờ.
  const placeholder = (
    <div className="topic-model__loading" style={{ height }}>
      {current?.kind === 'graph' && <GraphPoster graph={current.graph} />}
    </div>
  );

  return (
    <figure ref={figRef} className="topic-model" style={{ minHeight: height }}>
      {current && near ? (
        <Suspense fallback={placeholder}>
          {current.kind === 'graph' ? (
            <Graph3D
              key={topicId}
              height={height}
              graph={current.graph}
              caption={caption}
              animate={BFS_TOPICS.has(topicId) ? 'bfs' : 'none'}
            />
          ) : (
            <Board3D key={topicId} topicId={topicId} height={height} />
          )}
        </Suspense>
      ) : (
        placeholder
      )}
      <figcaption className="visually-hidden">Mô hình 3D của chủ đề, kéo để xoay</figcaption>
    </figure>
  );
}
