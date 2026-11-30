import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { VizGraph } from '@/visualizer/types';
import { bfsLayers, layoutGraph, type Vec3 } from './graphLayout';
import LoopKick from './LoopKick';
import PaletteSync from './PaletteSync';
import { SCENE_DPR, type ScenePalette } from './sceneEnv';

/** Thời lượng một lớp BFS và thời gian giữ trạng thái cuối, giây. */
export const LAYER_SECONDS = 1.0;
export const HOLD_SECONDS = 1.8;
const NODE_R = 0.34;
const ARROW_LEN = 0.38;
const ARROW_R = 0.16;
/** Tỉ lệ khung mà đồ thị chiếm khi khớp camera. */
const FIT_RATIO = 0.86;
const FOV = 45;

export interface Graph3DSceneProps {
  graph: VizGraph;
  palette: ScenePalette;
  playing: boolean;
  /** Không chuyển động tự động (prefers-reduced-motion). */
  reduced: boolean;
  frameloop: 'always' | 'demand' | 'never';
  /** Đổi giá trị để phát lại từ đầu. */
  resetKey: number;
  /** Báo bước hiện tại: 0..maxLayer là lớp đang lan, maxLayer+1 là xong. */
  onStep: (step: number, maxLayer: number) => void;
  /** Kênh lệnh camera (zoom, đặt lại) từ thanh công cụ. */
  cameraApi?: { current: CameraApi | null };
  /** false: cảnh tĩnh, không tô màu lan BFS. */
  animateBfs?: boolean;
}

interface Timeline {
  t: number;
}

type NodeColors = Record<'node' | 'active' | 'visited' | 'done', THREE.Color>;
type EdgeColors = Record<'edge' | 'arrow' | 'active' | 'visited' | 'done', THREE.Color>;

function phaseOf(t: number): number {
  return t / LAYER_SECONDS;
}

/* ---------- Nhãn chữ (sprite + CanvasTexture) ---------- */

interface LabelProps {
  text: string;
  color: string;
  halo: string;
  /** Chiều cao sprite trong không gian 3D. */
  size: number;
  position?: Vec3;
}

/**
 * Nhãn vẽ bằng CanvasTexture ngay trong cảnh WebGL (không tạo React root
 * riêng như drei Html), luôn nằm trên cùng nhờ depthTest = false.
 */
export function LabelSprite({ text, color, halo, size, position }: LabelProps) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const h = 64;
    const family =
      getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() ||
      'monospace';
    const font = `700 40px ${family}`;
    const probe = canvas.getContext('2d');
    let w = 64;
    if (probe) {
      probe.font = font;
      w = Math.max(64, Math.ceil(probe.measureText(text).width) + 24);
    }
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    if (c) {
      c.font = font;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 10;
      c.strokeStyle = halo;
      c.strokeText(text, w / 2, h / 2 + 2);
      c.fillStyle = color;
      c.fillText(text, w / 2, h / 2 + 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { texture: tex, aspect: w / h };
  }, [text, color, halo]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={position} scale={[size * aspect, size, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} toneMapped={false} />
    </sprite>
  );
}

/* ---------- Đỉnh ---------- */

interface NodeProps {
  id: string;
  label: string;
  pos: Vec3;
  dist: number | undefined;
  maxLayer: number;
  timeline: Timeline;
  /** Khi tạm dừng thì đặt màu ngay, không nội suy (khung render thưa). */
  smooth: boolean;
  colors: NodeColors;
  palette: ScenePalette;
}

function NodeBall({
  id,
  label,
  pos,
  dist,
  maxLayer,
  timeline,
  smooth,
  colors,
  palette,
}: NodeProps) {
  const group = useRef<THREE.Group>(null);
  const core = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((_, delta) => {
    const c = core.current;
    const h = halo.current;
    const g = group.current;
    if (!c || !h || !g) return;
    const phase = phaseOf(timeline.t);
    let target = colors.node;
    let glow = 0;
    let scale = 1;
    if (dist !== undefined) {
      if (phase >= maxLayer + 1) {
        target = colors.done;
        glow = 0.18;
      } else if (phase >= dist + 1) {
        target = colors.visited;
        glow = 0.16;
      } else if (phase >= dist) {
        target = colors.active;
        glow = 0.3;
        scale = 1.15 + 0.05 * Math.sin((phase - dist) * Math.PI * 2);
      }
    }
    const k = smooth ? 1 - Math.exp(-Math.min(delta, 0.1) * 12) : 1;
    c.color.lerp(target, k);
    h.color.lerp(target, k);
    h.opacity += (glow - h.opacity) * k;
    g.scale.setScalar(g.scale.x + (scale - g.scale.x) * k);
  });

  return (
    <group position={pos}>
      <group ref={group}>
        <mesh name={`node-${id}`}>
          <sphereGeometry args={[NODE_R, 32, 16]} />
          {/* Lõi không chịu tone mapping để màu khớp đúng token --viz-* */}
          <meshBasicMaterial ref={core} color={colors.node} toneMapped={false} />
        </mesh>
        <mesh scale={1.55}>
          <sphereGeometry args={[NODE_R, 24, 12]} />
          <meshBasicMaterial
            ref={halo}
            color={colors.node}
            transparent
            opacity={0}
            side={THREE.BackSide}
            depthWrite={false}
            blending={palette.light ? THREE.NormalBlending : THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </group>
      <LabelSprite text={label} color={palette.text} halo={palette.bg} size={0.6} />
    </group>
  );
}

/* ---------- Cạnh ---------- */

interface EdgeProps {
  a: Vec3;
  b: Vec3;
  directed: boolean;
  weight: number | undefined;
  /** Lớp của đỉnh cha nếu là cạnh cây BFS (theo chiều a → b). */
  treeFrom: number | undefined;
  /** Cạnh cây đi theo chiều b → a (đồ thị vô hướng). */
  reversed: boolean;
  maxLayer: number;
  timeline: Timeline;
  colors: EdgeColors;
  palette: ScenePalette;
}

function EdgeLine({
  a,
  b,
  directed,
  weight,
  treeFrom,
  reversed,
  maxLayer,
  timeline,
  colors,
  palette,
}: EdgeProps) {
  // Rút ngắn hai đầu để cạnh không xuyên qua khối cầu và chừa chỗ cho mũi tên.
  const geom = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va).normalize();
    const start = va.clone().addScaledVector(dir, NODE_R);
    const end = vb.clone().addScaledVector(dir, -(NODE_R + (directed ? ARROW_LEN : 0)));
    const tip = vb.clone().addScaledVector(dir, -(NODE_R + ARROW_LEN / 2));
    const mid = va.clone().lerp(vb, 0.5);
    return { start, end, dir, tip, mid: [mid.x, mid.y, mid.z] as Vec3 };
  }, [a, b, directed]);

  const objects = useMemo(() => {
    const baseGeo = new THREE.BufferGeometry().setFromPoints([geom.start, geom.end]);
    const baseMat = new THREE.LineBasicMaterial({
      color: colors.edge,
      transparent: true,
      opacity: palette.light ? 1 : 0.9,
      toneMapped: false,
    });
    const base = new THREE.Line(baseGeo, baseMat);
    const hiGeo = new THREE.BufferGeometry().setFromPoints([geom.start, geom.start]);
    const hiMat = new THREE.LineBasicMaterial({ color: colors.visited, toneMapped: false });
    const hi = new THREE.Line(hiGeo, hiMat);
    hi.visible = false;
    return { base, baseGeo, baseMat, hi, hiGeo, hiMat };
  }, [geom, colors, palette.light]);

  useEffect(
    () => () => {
      objects.baseGeo.dispose();
      objects.baseMat.dispose();
      objects.hiGeo.dispose();
      objects.hiMat.dispose();
    },
    [objects],
  );

  const packet = useRef<THREE.Mesh>(null);
  const arrowMat = useRef<THREE.MeshBasicMaterial>(null);
  const cur = useMemo(() => new THREE.Vector3(), []);
  const arrowQuat = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), geom.dir),
    [geom],
  );

  useFrame(() => {
    if (treeFrom === undefined) {
      objects.hi.visible = false;
      if (arrowMat.current) arrowMat.current.color.copy(colors.arrow);
      return;
    }
    const phase = phaseOf(timeline.t);
    const p = Math.min(Math.max(phase - treeFrom, 0), 1);
    const from = reversed ? geom.end : geom.start;
    const to = reversed ? geom.start : geom.end;
    const pos = objects.hiGeo.attributes.position as THREE.BufferAttribute;
    cur.copy(from).lerp(to, p);
    pos.setXYZ(0, from.x, from.y, from.z);
    pos.setXYZ(1, cur.x, cur.y, cur.z);
    pos.needsUpdate = true;
    objects.hi.visible = p > 0;
    objects.hiMat.color.copy(phase >= maxLayer + 1 ? colors.done : colors.visited);
    if (packet.current) {
      packet.current.visible = p > 0 && p < 1;
      packet.current.position.copy(cur);
    }
    if (arrowMat.current) {
      arrowMat.current.color.copy(p >= 1 ? objects.hiMat.color : colors.arrow);
    }
  });

  return (
    <group>
      <primitive object={objects.base} />
      <primitive object={objects.hi} />
      {treeFrom !== undefined && (
        <mesh ref={packet} visible={false}>
          <sphereGeometry args={[0.09, 12, 8]} />
          <meshBasicMaterial color={colors.active} toneMapped={false} />
        </mesh>
      )}
      {directed && (
        <mesh position={geom.tip} quaternion={arrowQuat}>
          <coneGeometry args={[ARROW_R, ARROW_LEN, 20]} />
          <meshBasicMaterial ref={arrowMat} color={colors.arrow} toneMapped={false} />
        </mesh>
      )}
      {weight !== undefined && (
        <LabelSprite
          text={String(weight)}
          color={palette.muted}
          halo={palette.bg}
          size={0.48}
          position={geom.mid}
        />
      )}
    </group>
  );
}

/* ---------- Camera: khớp khung, zoom có kiểm soát, đặt lại, dao động nhẹ ---------- */

/** Giới hạn góc nhìn: đồ thị phẳng không bao giờ bị nhìn từ cạnh. */
export const AZIMUTH_LIMIT = THREE.MathUtils.degToRad(35);
export const POLAR_MIN = THREE.MathUtils.degToRad(70);
export const POLAR_MAX = THREE.MathUtils.degToRad(110);
export const ZOOM_MIN = 0.6;
export const ZOOM_MAX = 1.6;
const SWAY = THREE.MathUtils.degToRad(16);
const SWAY_PERIOD = 14;
const IDLE_RESUME = 5;

/** Lệnh điều khiển camera từ thanh công cụ DOM. */
export interface CameraApi {
  zoom: (factor: number) => void;
  reset: () => void;
  /** Báo người dùng vừa tương tác: tạm dừng dao động. */
  touch: () => void;
}

interface OrbitLike {
  target: THREE.Vector3;
  update: () => void;
  minDistance: number;
  maxDistance: number;
  getAzimuthalAngle: () => number;
  getPolarAngle: () => number;
}

function isOrbit(c: unknown): c is OrbitLike {
  return typeof c === 'object' && c !== null && 'target' in c && 'update' in c;
}

export function CameraRig({
  positions,
  apiRef,
  sway,
  reduced,
}: {
  positions: Map<string, Vec3>;
  apiRef: { current: CameraApi | null };
  sway: boolean;
  reduced: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls);
  const invalidate = useThree((s) => s.invalidate);
  const fit = useRef(10);
  const anim = useRef<{ dist: number; az: number | null; pol: number | null } | null>(null);
  const idle = useRef(0);
  const swayT = useRef(0);
  const swayAmp = useRef(0);

  // Khớp khoảng cách theo khung; giữ nguyên hướng nhìn hiện tại khi resize.
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || positions.size === 0) return;
    let hw = 0;
    let hh = 0;
    let hz = 0;
    for (const [x, y, z] of positions.values()) {
      hw = Math.max(hw, Math.abs(x));
      hh = Math.max(hh, Math.abs(y));
      hz = Math.max(hz, Math.abs(z));
    }
    hw += NODE_R * 1.6;
    hh += NODE_R * 1.6;
    const aspect = size.width / Math.max(size.height, 1);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(hh / (tan * FIT_RATIO), hw / (tan * aspect * FIT_RATIO)) + hz * 0.5;
    const prevFit = fit.current;
    fit.current = d;
    const len = camera.position.length();
    const ratio = len > 0 && prevFit > 0 ? len / prevFit : 1;
    const dir = len > 0 ? camera.position.clone().normalize() : new THREE.Vector3(0, 0, 1);
    camera.position.copy(dir.multiplyScalar(d * THREE.MathUtils.clamp(ratio, ZOOM_MIN, ZOOM_MAX)));
    camera.near = 0.1;
    camera.far = d * 6 + 20;
    camera.updateProjectionMatrix();
    if (isOrbit(controls)) {
      controls.target.set(0, 0, 0);
      controls.minDistance = d * ZOOM_MIN;
      controls.maxDistance = d * ZOOM_MAX;
      controls.update();
    }
    invalidate();
  }, [camera, size.width, size.height, positions, controls, invalidate]);

  useEffect(() => {
    apiRef.current = {
      zoom: (factor) => {
        idle.current = 0;
        const cur = anim.current?.dist ?? camera.position.length();
        const dist = THREE.MathUtils.clamp(cur * factor, fit.current * ZOOM_MIN, fit.current * ZOOM_MAX);
        anim.current = { dist, az: null, pol: null };
        invalidate();
      },
      reset: () => {
        idle.current = 0;
        swayT.current = 0;
        anim.current = { dist: fit.current, az: 0, pol: Math.PI / 2 };
        invalidate();
      },
      touch: () => {
        idle.current = 0;
        swayAmp.current = 0;
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, invalidate]);

  useFrame((_, delta) => {
    if (!isOrbit(controls)) return;
    const dt = Math.min(delta, 0.1);
    const a = anim.current;
    const sph = new THREE.Spherical().setFromVector3(camera.position);
    let moved = false;
    if (a) {
      const k = reduced ? 1 : 1 - Math.exp(-dt * 10);
      sph.radius += (a.dist - sph.radius) * k;
      if (a.az !== null) sph.theta += (a.az - sph.theta) * k;
      if (a.pol !== null) sph.phi += (a.pol - sph.phi) * k;
      const doneR = Math.abs(a.dist - sph.radius) < 0.01;
      const doneA = a.az === null || Math.abs(a.az - sph.theta) < 0.002;
      const doneP = a.pol === null || Math.abs(a.pol - sph.phi) < 0.002;
      if (doneR && doneA && doneP) anim.current = null;
      moved = true;
    } else if (sway && !reduced) {
      // Dao động nhẹ quanh góc hiện tại, bắt đầu lại sau vài giây rảnh tay.
      idle.current += dt;
      if (idle.current > IDLE_RESUME) {
        swayAmp.current = Math.min(1, swayAmp.current + dt / 0.6);
        const prev = Math.sin((swayT.current / SWAY_PERIOD) * Math.PI * 2);
        swayT.current += dt;
        const cur = Math.sin((swayT.current / SWAY_PERIOD) * Math.PI * 2);
        sph.theta = THREE.MathUtils.clamp(
          sph.theta + (cur - prev) * SWAY * swayAmp.current,
          -AZIMUTH_LIMIT,
          AZIMUTH_LIMIT,
        );
        moved = true;
      }
    }
    if (moved) {
      camera.position.setFromSpherical(sph);
      camera.lookAt(controls.target);
      controls.update();
      invalidate();
    }
  });

  return null;
}

/* ---------- Camera tự khớp khung bao (giữ cho tương thích) ---------- */

export function CameraFit({ positions }: { positions: Map<string, Vec3> }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || positions.size === 0) return;
    let hw = 0;
    let hh = 0;
    let hz = 0;
    for (const [x, y, z] of positions.values()) {
      hw = Math.max(hw, Math.abs(x));
      hh = Math.max(hh, Math.abs(y));
      hz = Math.max(hz, Math.abs(z));
    }
    // Cộng bán kính đỉnh và halo để không cắt mép.
    hw += NODE_R * 1.6;
    hh += NODE_R * 1.6;
    const aspect = size.width / Math.max(size.height, 1);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist =
      Math.max(hh / (tan * FIT_RATIO), hw / (tan * aspect * FIT_RATIO)) + hz * 0.5;
    camera.position.set(0, 0, dist);
    camera.near = 0.1;
    camera.far = dist * 4 + 20;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const orbit = controls as unknown as { target?: THREE.Vector3; update?: () => void } | null;
    orbit?.target?.set(0, 0, 0);
    orbit?.update?.();
    invalidate();
  }, [camera, size.width, size.height, positions, controls, invalidate]);

  return null;
}

/* ---------- Đồng hồ animation ---------- */

interface ClockProps {
  timeline: Timeline;
  playing: boolean;
  total: number;
  maxLayer: number;
  onStep: (step: number, maxLayer: number) => void;
}

function TimelineClock({ timeline, playing, total, maxLayer, onStep }: ClockProps) {
  const last = useRef('');
  useFrame((_, delta) => {
    if (playing) {
      timeline.t += Math.min(delta, 0.1);
      if (timeline.t >= total) timeline.t = 0;
    }
    const step = Math.min(Math.floor(phaseOf(timeline.t)), maxLayer + 1);
    const key = `${step}/${maxLayer}`;
    if (key !== last.current) {
      last.current = key;
      onStep(step, maxLayer);
    }
  });
  return null;
}

/* ---------- Cảnh chính ---------- */

export default function Graph3DScene({
  graph,
  palette,
  playing,
  reduced,
  frameloop,
  resetKey,
  onStep,
  cameraApi,
  animateBfs = true,
}: Graph3DSceneProps) {
  const positions = useMemo(() => layoutGraph(graph), [graph]);
  const source = graph.nodes[0]?.id ?? '';
  const bfs = useMemo(() => bfsLayers(graph, source), [graph, source]);
  const total = (bfs.maxLayer + 1) * LAYER_SECONDS + HOLD_SECONDS;

  const nodeColors = useMemo<NodeColors>(
    () => ({
      // Nền sáng: đỉnh chưa xét và đỉnh đã thăm dùng màu đậm để không chìm vào nền.
      node: new THREE.Color(palette.nodeStrong),
      active: new THREE.Color(palette.active),
      visited: new THREE.Color(palette.light ? palette.visitedLine : palette.visited),
      done: new THREE.Color(palette.done),
    }),
    [palette],
  );
  const edgeColors = useMemo<EdgeColors>(
    () => ({
      edge: new THREE.Color(palette.edgeStrong),
      arrow: new THREE.Color(palette.muted),
      active: new THREE.Color(palette.active),
      visited: new THREE.Color(palette.light ? palette.visitedLine : palette.visited),
      done: new THREE.Color(palette.done),
    }),
    [palette],
  );

  // Đồng hồ dùng chung, đột biến trực tiếp để không render lại React mỗi khung.
  const timeline = useMemo<Timeline>(
    () => ({ t: reduced && resetKey === 0 ? total - HOLD_SECONDS / 2 : 0 }),
    // total suy ra từ graph nên không cần đưa vào phụ thuộc.
    [resetKey, graph, reduced],
  );

  return (
    <Canvas
      frameloop={frameloop}
      dpr={SCENE_DPR}
      resize={{ debounce: { scroll: 50, resize: 0 } }}
      camera={{ position: [0, 0, 12.5], fov: FOV, near: 0.1, far: 100 }}
      gl={{ antialias: true, powerPreference: 'low-power' }}
    >
      <PaletteSync palette={palette} />
      <TimelineClock
        timeline={timeline}
        playing={playing}
        total={total}
        maxLayer={bfs.maxLayer}
        onStep={onStep}
      />

      {graph.edges.map((e) => {
        const a = positions.get(e.from);
        const b = positions.get(e.to);
        if (!a || !b) return null;
        const t = animateBfs ? bfs.tree.get(e.id) : undefined;
        const reversed = t !== undefined && t[0] === e.to;
        const treeFrom = t ? bfs.dist.get(t[0]) : undefined;
        return (
          <EdgeLine
            key={e.id}
            a={a}
            b={b}
            directed={graph.directed}
            weight={e.weight}
            treeFrom={treeFrom}
            reversed={reversed}
            maxLayer={bfs.maxLayer}
            timeline={timeline}
            colors={edgeColors}
            palette={palette}
          />
        );
      })}

      {graph.nodes.map((n) => {
        const p = positions.get(n.id);
        if (!p) return null;
        return (
          <NodeBall
            key={n.id}
            id={n.id}
            label={n.label ?? n.id}
            pos={p}
            dist={animateBfs ? bfs.dist.get(n.id) : undefined}
            maxLayer={bfs.maxLayer}
            timeline={timeline}
            smooth={playing}
            colors={nodeColors}
            palette={palette}
          />
        );
      })}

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
        onStart={() => cameraApi?.current?.touch()}
      />
      {cameraApi ? (
        <CameraRig positions={positions} apiRef={cameraApi} sway={playing} reduced={reduced} />
      ) : (
        <CameraFit positions={positions} />
      )}
      <LoopKick frameloop={frameloop} />
    </Canvas>
  );
}
