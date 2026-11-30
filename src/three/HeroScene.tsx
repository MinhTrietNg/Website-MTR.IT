import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerState } from './HeroCanvas';
import SceneBoundary from './SceneBoundary';
import {
  hasWebGL,
  readScenePalette,
  useThemeVersion,
  useInView,
  usePrefersReducedMotion,
} from './sceneEnv';
import './HeroScene.css';

const HeroCanvas = lazy(() => import('./HeroCanvas'));

/** Hình tĩnh thay thế: vài đỉnh và cạnh bằng SVG, dùng khi chưa tải / không có WebGL. */
function HeroStatic() {
  const nodes: [number, number, number][] = [
    [50, 14, 0],
    [28, 30, 1],
    [72, 30, 1],
    [18, 56, 2],
    [44, 50, 2],
    [66, 58, 2],
    [84, 52, 2],
    [34, 78, 3],
    [58, 84, 3],
  ];
  const edges: [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 3],
    [1, 4],
    [2, 5],
    [2, 6],
    [4, 7],
    [5, 8],
    [4, 5],
  ];
  return (
    <svg className="home-hero-static" viewBox="0 0 100 100" aria-hidden="true">
      {edges.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={nodes[a][0]}
          y1={nodes[a][1]}
          x2={nodes[b][0]}
          y2={nodes[b][1]}
        />
      ))}
      {nodes.map(([x, y, layer]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.4} data-layer={layer} />
      ))}
    </svg>
  );
}

/** Cảnh 3D ở hero trang chủ; three.js được nạp lười. */
export default function HeroScene() {
  const reduced = usePrefersReducedMotion();
  const [webgl] = useState(() => hasWebGL());
  // Đọc lại token mỗi khi chế độ sáng/tối đổi.
  const themeVersion = useThemeVersion();
  const palette = useMemo(
    () => (webgl ? readScenePalette() : null),
    // themeVersion chỉ dùng để kích hoạt đọc lại.
    [webgl, themeVersion],
  );
  const frameRef = useRef<HTMLDivElement>(null);
  const inView = useInView(frameRef);
  const pointer = useRef<PointerState>({ x: 0, y: 0 });

  // Theo dõi chuột trên toàn cửa sổ để cảnh nghiêng nhẹ.
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced]);

  const frameloop = !inView ? 'never' : reduced ? 'demand' : 'always';

  return (
    <div ref={frameRef} className="home-hero-scene">
      {webgl && palette ? (
        <SceneBoundary fallback={<HeroStatic />}>
          <Suspense fallback={<HeroStatic />}>
            <HeroCanvas
              palette={palette}
              reduced={reduced}
              frameloop={frameloop}
              pointer={pointer}
            />
          </Suspense>
        </SceneBoundary>
      ) : (
        <HeroStatic />
      )}
    </div>
  );
}
