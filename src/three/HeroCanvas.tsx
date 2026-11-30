import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { hashUnit } from './graphLayout';
import LoopKick from './LoopKick';
import PaletteSync from './PaletteSync';
import { SCENE_DPR, type ScenePalette } from './sceneEnv';

/** Thời gian sóng BFS đi qua một lớp và thời gian nghỉ cuối chu kỳ, giây. */
const WAVE_STEP = 0.7;
const WAVE_REST = 1.2;
const NODE_COUNT = 34;
const RADIUS = 3.6;
const CORE_R = 0.11;
const HALO_R = 0.22;

export interface PointerState {
  x: number;
  y: number;
}

export interface HeroCanvasProps {
  palette: ScenePalette;
  reduced: boolean;
  frameloop: 'always' | 'demand' | 'never';
  /** Vị trí chuột chuẩn hoá -1..1 theo cửa sổ. */
  pointer: MutableRefObject<PointerState>;
}

interface HeroGraph {
  points: THREE.Vector3[];
  edges: [number, number][];
  dist: number[];
  maxLayer: number;
}

/** Dựng đồ thị tất định: điểm trên mặt cầu Fibonacci, nối 2–3 láng giềng gần. */
function buildHeroGraph(): HeroGraph {
  const points: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < NODE_COUNT; i++) {
    const y = 1 - (i / (NODE_COUNT - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const jitter = 0.82 + hashUnit(`hero-${i}`) * 0.3;
    points.push(
      new THREE.Vector3(Math.cos(th) * r, y * 0.86, Math.sin(th) * r).multiplyScalar(
        RADIUS * jitter,
      ),
    );
  }
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  points.forEach((p, i) => {
    const near = points
      .map((q, j) => ({ j, d: p.distanceToSquared(q) }))
      .filter((o) => o.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, i % 3 === 0 ? 3 : 2);
    for (const { j } of near) {
      const k = key(i, j);
      if (seen.has(k)) continue;
      seen.add(k);
      edges.push([i, j]);
    }
  });
  // BFS từ đỉnh trên cùng để có các lớp sóng.
  const adj: number[][] = points.map(() => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const dist = points.map(() => -1);
  dist[0] = 0;
  const queue = [0];
  let maxLayer = 0;
  for (let h = 0; h < queue.length; h++) {
    const u = queue[h];
    for (const v of adj[u]) {
      if (dist[v] !== -1) continue;
      dist[v] = dist[u] + 1;
      maxLayer = Math.max(maxLayer, dist[v]);
      queue.push(v);
    }
  }
  return { points, edges, dist, maxLayer };
}

function HeroGraphMesh({ palette, reduced, pointer }: Omit<HeroCanvasProps, 'frameloop'>) {
  const data = useMemo(buildHeroGraph, []);
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const cores = useRef<THREE.InstancedMesh>(null);
  const halos = useRef<THREE.InstancedMesh>(null);
  const clock = useRef(0);

  const colors = useMemo(
    () => ({
      node: new THREE.Color(palette.node),
      // Nền sáng: màu tô "đã thăm" quá nhạt, dùng màu viền đậm hơn.
      visited: new THREE.Color(palette.light ? palette.visitedLine : palette.visited),
      active: new THREE.Color(palette.active),
      edge: new THREE.Color(palette.edge),
      star: new THREE.Color(palette.text),
      bg: new THREE.Color(palette.bg),
    }),
    [palette],
  );

  // Hình học tự tạo: giữ để dispose khi unmount.
  const lines = useMemo(() => {
    const pos = new Float32Array(data.edges.length * 6);
    data.edges.forEach(([a, b], i) => {
      const pa = data.points[a];
      const pb = data.points[b];
      pos.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], i * 6);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(data.edges.length * 6), 3),
    );
    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    return { geo, mat, obj: new THREE.LineSegments(geo, mat) };
  }, [data]);

  const stars = useMemo(() => {
    const n = 220;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = hashUnit(`s${i}a`) * 2 - 1;
      const th = hashUnit(`s${i}b`) * Math.PI * 2;
      const r = 9 + hashUnit(`s${i}c`) * 9;
      const s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(th) * s * r, u * r, Math.sin(th) * s * r], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: colors.star,
      size: 0.045,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    return { geo, mat, obj: new THREE.Points(geo, mat) };
  }, [colors]);

  useEffect(
    () => () => {
      lines.geo.dispose();
      lines.mat.dispose();
    },
    [lines],
  );
  useEffect(
    () => () => {
      stars.geo.dispose();
      stars.mat.dispose();
    },
    [stars],
  );

  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      c: new THREE.Color(),
      q: new THREE.Quaternion(),
      s: new THREE.Vector3(),
    }),
    [],
  );
  const nodeColors = useMemo(() => data.points.map(() => new THREE.Color()), [data]);
  const cycle = (data.maxLayer + 1) * WAVE_STEP + WAVE_REST;

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    if (!reduced) clock.current = (clock.current + delta) % cycle;
    const t = reduced ? cycle : clock.current;
    // Mờ dần cuối chu kỳ để sóng mới bắt đầu từ nền tối.
    const fade = reduced ? 1 : Math.min(Math.max((cycle - t) / 0.6, 0), 1);

    const core = cores.current;
    const halo = halos.current;
    if (!core || !halo) return;

    data.points.forEach((p, i) => {
      const d = data.dist[i];
      const local = d < 0 ? -1 : t - d * WAVE_STEP;
      const level = local < 0 ? 0 : Math.min(local / 0.25, 1) * fade;
      const pulse = local < 0 || reduced ? 0 : Math.exp(-local * 3.2);
      const c = nodeColors[i];
      c.copy(colors.node).lerp(colors.visited, level).lerp(colors.active, pulse * 0.9);
      const s = 1 + pulse * 0.8;
      tmp.m.compose(p, tmp.q, tmp.s.setScalar(s));
      core.setMatrixAt(i, tmp.m);
      core.setColorAt(i, c);
      const hs = 0.5 + level * 0.3 + pulse * 0.8;
      tmp.m.compose(p, tmp.q, tmp.s.setScalar(hs));
      halo.setMatrixAt(i, tmp.m);
      const glow = 0.25 + level * 0.35 + pulse * 0.6;
      // Nền sáng: nhạt dần về màu nền thay vì tối dần về đen.
      if (palette.light) tmp.c.copy(colors.bg).lerp(c, Math.min(glow, 1));
      else tmp.c.copy(c).multiplyScalar(glow);
      halo.setColorAt(i, tmp.c);
    });
    core.instanceMatrix.needsUpdate = true;
    halo.instanceMatrix.needsUpdate = true;
    if (core.instanceColor) core.instanceColor.needsUpdate = true;
    if (halo.instanceColor) halo.instanceColor.needsUpdate = true;

    const col = lines.geo.getAttribute('color') as THREE.BufferAttribute;
    data.edges.forEach(([a, b], i) => {
      tmp.c.copy(colors.edge).lerp(nodeColors[a], 0.55);
      col.setXYZ(i * 2, tmp.c.r, tmp.c.g, tmp.c.b);
      tmp.c.copy(colors.edge).lerp(nodeColors[b], 0.55);
      col.setXYZ(i * 2 + 1, tmp.c.r, tmp.c.g, tmp.c.b);
    });
    col.needsUpdate = true;

    if (!reduced) {
      if (inner.current) inner.current.rotation.y += delta * 0.07;
      if (outer.current) {
        const k = 1 - Math.exp(-delta * 2.5);
        const o = outer.current.rotation;
        o.x += (pointer.current.y * 0.22 - o.x) * k;
        o.y += (pointer.current.x * 0.25 - o.y) * k;
      }
    }
  });

  return (
    <group ref={outer}>
      <primitive object={stars.obj} />
      <group ref={inner} rotation={[0.25, 0, -0.12]}>
        <primitive object={lines.obj} />
        <instancedMesh ref={cores} args={[undefined, undefined, data.points.length]}>
          <sphereGeometry args={[CORE_R, 20, 12]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        <instancedMesh ref={halos} args={[undefined, undefined, data.points.length]}>
          <sphereGeometry args={[HALO_R, 16, 10]} />
          {/* Cộng sáng chỉ hợp nền tối; nền sáng thì quầng thành vệt trắng nên trộn thường. */}
          <meshBasicMaterial
            transparent
            opacity={palette.light ? 0.22 : 0.35}
            blending={palette.light ? THREE.NormalBlending : THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </instancedMesh>
      </group>
    </group>
  );
}

/** Cảnh 3D của trang chủ: đồ thị phát sáng với sóng BFS lan theo lớp. */
export default function HeroCanvas({ palette, reduced, frameloop, pointer }: HeroCanvasProps) {
  return (
    <Canvas
      frameloop={frameloop}
      dpr={SCENE_DPR}
      camera={{ position: [0, 0, 10], fov: 42, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
    >
      <PaletteSync palette={palette} clear={false} />
      <HeroGraphMesh palette={palette} reduced={reduced} pointer={pointer} />
      <LoopKick frameloop={frameloop} />
    </Canvas>
  );
}
