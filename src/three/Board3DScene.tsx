import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { CellState } from '@/visualizer/types';
import type { Vec3 } from './graphLayout';
import LoopKick from './LoopKick';
import PaletteSync from './PaletteSync';
import { SCENE_DPR, type ScenePalette } from './sceneEnv';
import {
  AZIMUTH_LIMIT,
  CameraRig,
  LabelSprite,
  POLAR_MAX,
  POLAR_MIN,
  type CameraApi,
} from './Graph3DScene';

/** Một khung hình của hàng ô: giá trị và trạng thái từng cột. */
export interface BoardFrame {
  values: string[];
  states: CellState[];
}

export interface Board3DSceneProps {
  frames: BoardFrame[];
  palette: ScenePalette;
  playing: boolean;
  reduced: boolean;
  frameloop: 'always' | 'demand' | 'never';
  cameraApi: { current: CameraApi | null };
  /** Khung đang hiển thị (để vẽ nhãn giá trị). */
  frame: number;
  /** Báo chỉ số khung đang hiển thị. */
  onFrame: (i: number) => void;
}

const STEP_SECONDS = 0.8;
const COL_W = 0.8;
const COL_GAP = 0.25;
const MAX_H = 3.2;
const FLAT_H = 1.0;
/** Cột giá trị 0 vẫn cao đủ để thấy khối và nhãn (trạng thái đầu không "phẳng"). */
const MIN_H = 0.35;

function numeric(v: string): number | null {
  const t = v.trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function stateColor(s: CellState, p: ScenePalette): string {
  switch (s) {
    case 'active':
      return p.active;
    case 'compare':
      return p.frontier;
    case 'swap':
    case 'highlight':
      return p.accent2;
    case 'window':
    case 'selected':
      return p.visited;
    case 'sorted':
      return p.done;
    default:
      // Nền tối: --viz-default quá tối dưới ánh sáng 3D, dùng chữ phụ cho cột chưa xét.
      // Nền sáng: chữ phụ lại thành khối gần đen, dùng --viz-default pha đậm.
      return p.light ? p.nodeStrong : p.muted;
  }
}

interface ColumnProps {
  i: number;
  x: number;
  frames: BoardFrame[];
  heights: number[][];
  clock: { t: number; frame: number };
  palette: ScenePalette;
  smooth: boolean;
}

function Column({ i, x, frames, heights, clock, palette, smooth }: ColumnProps) {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const target = useMemo(() => new THREE.Color(), []);
  useFrame((_, delta) => {
    const m = mesh.current;
    const c = mat.current;
    if (!m || !c) return;
    const f = clock.frame;
    const h = heights[f]?.[i] ?? 0.05;
    const st = frames[f]?.states[i] ?? 'default';
    const k = smooth ? 1 - Math.exp(-Math.min(delta, 0.1) * 10) : 1;
    const cur = m.scale.y + (Math.max(h, 0.05) - m.scale.y) * k;
    m.scale.y = cur;
    m.position.y = cur / 2;
    target.set(stateColor(st, palette));
    c.color.lerp(target, k);
    c.opacity = st === 'muted' ? 0.3 : 1;
    c.transparent = st === 'muted';
  });
  return (
    <mesh ref={mesh} position={[x, 0.5, 0]}>
      <boxGeometry args={[COL_W, 1, COL_W]} />
      <meshStandardMaterial ref={mat} color={palette.node} roughness={0.55} metalness={0.05} />
    </mesh>
  );
}

function Clock({
  clock,
  playing,
  count,
  onFrame,
}: {
  clock: { t: number; frame: number };
  playing: boolean;
  count: number;
  onFrame: (i: number) => void;
}) {
  useFrame((_, delta) => {
    if (!playing || count <= 1) return;
    clock.t += Math.min(delta, 0.1);
    // Giữ khung cuối lâu hơn rồi lặp lại.
    const total = (count + 2) * STEP_SECONDS;
    if (clock.t >= total) clock.t = 0;
    const f = Math.min(count - 1, Math.floor(clock.t / STEP_SECONDS));
    if (f !== clock.frame) {
      clock.frame = f;
      onFrame(f);
    }
  });
  return null;
}

/** Cảnh 3D: các cột cao theo giá trị của hàng đầu tiên trong board, đổi màu theo trace. */
export default function Board3DScene({
  frames,
  palette,
  playing,
  reduced,
  frameloop,
  cameraApi,
  frame,
  onFrame,
}: Board3DSceneProps) {
  const n = frames.reduce((m, f) => Math.max(m, f.values.length), 0);
  const { heights, xs, positions, labels } = useMemo(() => {
    let max = 0;
    for (const f of frames) {
      for (const v of f.values) {
        const k = numeric(v);
        if (k !== null) max = Math.max(max, Math.abs(k));
      }
    }
    const hs = frames.map((f) =>
      f.values.map((v) => {
        const k = numeric(v);
        if (k === null || max === 0) return v.trim() === '' ? 0.05 : FLAT_H;
        return MIN_H + (Math.abs(k) / max) * (MAX_H - MIN_H);
      }),
    );
    const width = n * COL_W + (n - 1) * COL_GAP;
    const x0 = -width / 2 + COL_W / 2;
    const xsArr = Array.from({ length: n }, (_, i) => x0 + i * (COL_W + COL_GAP));
    const pos = new Map<string, Vec3>();
    // Khung bao cho camera: hai góc dưới và đỉnh cột cao nhất (tâm ở giữa chiều cao).
    pos.set('a', [-width / 2, -MAX_H / 2, 0]);
    pos.set('b', [width / 2, MAX_H / 2 + 0.6, 0]);
    const lb = Array.from({ length: n }, (_, i) => String(i));
    return { heights: hs, xs: xsArr, positions: pos, labels: lb };
  }, [frames, n]);

  const clock = useMemo(() => ({ t: 0, frame: reduced ? Math.max(0, frames.length - 1) : 0 }), [frames, reduced]);

  return (
    <Canvas
      frameloop={frameloop}
      dpr={SCENE_DPR}
      camera={{ position: [0, 0, 12], fov: 45, near: 0.1, far: 100 }}
      gl={{ antialias: true, powerPreference: 'low-power' }}
    >
      <PaletteSync palette={palette} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 8, 6]} intensity={1.4} />
      <Clock clock={clock} playing={playing && !reduced} count={frames.length} onFrame={onFrame} />
      <group position={[0, -MAX_H / 2, 0]}>
        {xs.map((x, i) => (
          <Column
            key={i}
            i={i}
            x={x}
            frames={frames}
            heights={heights}
            clock={clock}
            palette={palette}
            smooth={playing && !reduced}
          />
        ))}
        {xs.map((x, i) => {
          const f = Math.min(frame, frames.length - 1);
          const v = frames[f]?.values[i] ?? '';
          if (v.trim() === '') return null;
          return (
            <LabelSprite
              key={`v${i}-${v}`}
              text={v}
              color={palette.text}
              halo={palette.bg}
              size={0.42}
              position={[x, (heights[f]?.[i] ?? 0) + 0.32, 0]}
            />
          );
        })}
        {xs.map((x, i) => (
          <LabelSprite
            key={`l${i}`}
            text={labels[i] ?? ''}
            color={palette.muted}
            halo={palette.bg}
            size={0.42}
            position={[x, -0.35, COL_W / 2]}
          />
        ))}
      </group>
      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom
        zoomSpeed={0.6}
        enableDamping
        dampingFactor={0.1}
        rotateSpeed={0.5}
        minAzimuthAngle={-AZIMUTH_LIMIT}
        maxAzimuthAngle={AZIMUTH_LIMIT}
        minPolarAngle={POLAR_MIN}
        maxPolarAngle={POLAR_MAX}
        onStart={() => cameraApi.current?.touch()}
      />
      <CameraRig positions={positions} apiRef={cameraApi} sway={playing} reduced={reduced} />
      <LoopKick frameloop={frameloop} />
    </Canvas>
  );
}
