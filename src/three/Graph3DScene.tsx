import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type RootState } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { VizGraph } from '@/visualizer/types';
import { bfsLayers, layoutGraph, type Vec3 } from './graphLayout';
import LoopKick from './LoopKick';
import type { ScenePalette } from './sceneEnv';

/** Thời lượng một lớp BFS và thời gian giữ trạng thái cuối, giây. */
export const LAYER_SECONDS = 1.0;
export const HOLD_SECONDS = 1.8;
const NODE_R = 0.34;
const ARROW_LEN = 0.38;
const ARROW_R = 0.16;
/** Tỉ lệ khung mà đồ thị chiếm khi khớp camera. */
const FIT_RATIO = 0.8;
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
function LabelSprite({ text, color, halo, size, position }: LabelProps) {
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
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      </group>
      <LabelSprite text={label} color={palette.text} halo={palette.bg} size={0.52} />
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
      opacity: 0.9,
      toneMapped: false,
    });
    const base = new THREE.Line(baseGeo, baseMat);
    const hiGeo = new THREE.BufferGeometry().setFromPoints([geom.start, geom.start]);
    const hiMat = new THREE.LineBasicMaterial({ color: colors.visited, toneMapped: false });
    const hi = new THREE.Line(hiGeo, hiMat);
    hi.visible = false;
    return { base, baseGeo, baseMat, hi, hiGeo, hiMat };
  }, [geom, colors]);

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
          size={0.42}
          position={geom.mid}
        />
      )}
    </group>
  );
}

/* ---------- Camera tự khớp khung bao ---------- */

function CameraFit({ positions }: { positions: Map<string, Vec3> }) {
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
}: Graph3DSceneProps) {
  const positions = useMemo(() => layoutGraph(graph), [graph]);
  const source = graph.nodes[0]?.id ?? '';
  const bfs = useMemo(() => bfsLayers(graph, source), [graph, source]);
  const total = (bfs.maxLayer + 1) * LAYER_SECONDS + HOLD_SECONDS;

  const nodeColors = useMemo<NodeColors>(
    () => ({
      node: new THREE.Color(palette.node),
      active: new THREE.Color(palette.active),
      visited: new THREE.Color(palette.visited),
      done: new THREE.Color(palette.done),
    }),
    [palette],
  );
  const edgeColors = useMemo<EdgeColors>(
    () => ({
      edge: new THREE.Color(palette.edge),
      arrow: new THREE.Color(palette.muted),
      active: new THREE.Color(palette.active),
      visited: new THREE.Color(palette.visited),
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

  const onCreated = (state: RootState) => {
    state.gl.setClearColor(new THREE.Color(palette.bg), 1);
  };

  return (
    <Canvas
      frameloop={frameloop}
      dpr={[1, 2]}
      camera={{ position: [0, 0, 12.5], fov: FOV, near: 0.1, far: 100 }}
      gl={{ antialias: true, powerPreference: 'low-power' }}
      onCreated={onCreated}
    >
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
        const t = bfs.tree.get(e.id);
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
            dist={bfs.dist.get(n.id)}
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
        enableZoom={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.6}
        autoRotate={playing && !reduced}
        autoRotateSpeed={0.5}
      />
      <CameraFit positions={positions} />
      <LoopKick frameloop={frameloop} />
    </Canvas>
  );
}
