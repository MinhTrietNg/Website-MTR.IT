import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Roadmap } from '@/content/types';
import { hasVisualization } from '@/visualizer/registry';
import DifficultyDots from './DifficultyDots';
import RelevanceBadge from './RelevanceBadge';
import StatusIcon, { VizIcon } from './StatusIcon';
import { computeLayout, NODE_H, NODE_W, type LaidNode } from './layout';
import {
  indexTopics,
  STATUS_LABEL,
  statusOf,
  validPrereqs,
  type TopicStatus,
} from './model';
import './RoadmapTree.css';

interface RoadmapTreeProps {
  subjectId: string;
  roadmap: Roadmap;
  done: Set<string>;
}

/** Sơ đồ cây roadmap: stage xếp tầng từ trên xuống, cạnh cong từ tiên quyết. */
export default function RoadmapTree({ subjectId, roadmap, done }: RoadmapTreeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLAnchorElement>());
  const [width, setWidth] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const navigate = useNavigate();

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.floor(entry.contentRect.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const byId = useMemo(() => indexTopics(roadmap), [roadmap]);
  const layout = useMemo(() => computeLayout(roadmap, width), [roadmap, width]);

  const status = useMemo(() => {
    const m = new Map<string, TopicStatus>();
    roadmap.topics.forEach((t) => m.set(t.id, statusOf(t, byId, done)));
    return m;
  }, [roadmap, byId, done]);

  // Chủ đề đang được trỏ/chọn cùng các nút kề trực tiếp.
  const active = hovered ?? focused;
  const related = useMemo(() => {
    const s = new Set<string>();
    if (!active) return s;
    s.add(active);
    const t = byId.get(active);
    if (t) validPrereqs(t, byId).forEach((p) => s.add(p));
    roadmap.topics.forEach((o) => {
      if (validPrereqs(o, byId).includes(active)) s.add(o.id);
    });
    return s;
  }, [active, byId, roadmap]);

  const focusNode = useCallback((id: string) => {
    nodeRefs.current.get(id)?.focus();
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const cur = layout.nodes.find((n) => n.topic.id === focused);
    if (!cur) return;
    const next = pickNeighbor(layout.nodes, cur, e.key);
    if (next) {
      e.preventDefault();
      focusNode(next.topic.id);
    } else if (e.key === ' ') {
      e.preventDefault();
      navigate(`/hoc/${subjectId}/${cur.topic.id}`);
    }
  };

  return (
    <div className="roadmap-tree" ref={wrapRef}>
      {width > 0 && (
        <div
          className={active ? 'roadmap-tree__canvas has-active' : 'roadmap-tree__canvas'}
          style={{ width: layout.width, height: layout.height }}
          role="group"
          aria-label="Sơ đồ lộ trình. Dùng phím mũi tên để di chuyển giữa các chủ đề."
          onKeyDown={onKeyDown}
        >
          {layout.stages.map(({ group, y, height }) => {
            const total = group.topics.length;
            const n = group.topics.filter((t) => done.has(t.id)).length;
            return (
              <div
                key={group.stage.id}
                className="roadmap-tree__stage"
                style={{ top: y, height }}
              >
                <div className="roadmap-tree__stage-head">
                  <span className="roadmap-tree__stage-index">
                    Giai đoạn {group.index}
                  </span>
                  <span className="roadmap-tree__stage-title">
                    {group.stage.title}
                  </span>
                  <span className="roadmap-tree__stage-count">
                    {n}/{total}
                  </span>
                </div>
                {group.stage.goal && (
                  <p className="roadmap-tree__stage-goal">{group.stage.goal}</p>
                )}
              </div>
            );
          })}

          <svg
            className="roadmap-tree__edges"
            width={layout.width}
            height={layout.height}
            aria-hidden="true"
          >
            {layout.edges.map((e) => {
              const hot = active !== null && (e.from === active || e.to === active);
              const cls = [
                'roadmap-tree__edge',
                e.kind === 'far' ? 'roadmap-tree__edge--far' : '',
                done.has(e.from) ? 'is-done' : '',
                hot ? 'is-hot' : '',
              ].join(' ');
              return <path key={`${e.from}>${e.to}`} className={cls} d={e.d} />;
            })}
          </svg>

          {layout.nodes.map((n) => {
            const t = n.topic;
            const st = status.get(t.id) ?? 'locked';
            const viz = hasVisualization(t.id);
            const far = layout.farPrereqs.get(t.id) ?? [];
            const farNames = far.map((p) => shortTitle(byId.get(p)?.title ?? p));
            const cls = [
              'roadmap-node',
              `roadmap-node--${st}`,
              related.has(t.id) ? 'is-related' : '',
              active === t.id ? 'is-active' : '',
            ].join(' ');
            return (
              <Link
                key={t.id}
                ref={(el) => {
                  if (el) nodeRefs.current.set(t.id, el);
                  else nodeRefs.current.delete(t.id);
                }}
                to={`/hoc/${subjectId}/${t.id}`}
                className={cls}
                style={{ left: n.x, top: n.y, width: NODE_W, height: NODE_H }}
                aria-label={`${t.title}. ${STATUS_LABEL[st]}.${viz ? ' Có mô phỏng.' : ''}`}
                onMouseEnter={() => setHovered(t.id)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setFocused(t.id)}
                onBlur={() => setFocused((f) => (f === t.id ? null : f))}
              >
                <span className="roadmap-node__top">
                  <span className="roadmap-node__status">
                    <StatusIcon status={st} />
                  </span>
                  <span className="roadmap-node__title">{t.title}</span>
                </span>
                <span className="roadmap-node__meta">
                  <DifficultyDots level={t.difficulty} />
                  <RelevanceBadge value={t.hsgRelevance} />
                  {viz && (
                    <span className="roadmap-node__viz" title="Có mô phỏng code">
                      <VizIcon />
                      Mô phỏng
                    </span>
                  )}
                </span>
                {farNames.length > 0 && (
                  <span className="roadmap-node__needs" title={`Cần học trước: ${farNames.join(', ')}`}>
                    <span className="roadmap-node__needs-text">Cần: {farNames[0]}</span>
                    {farNames.length > 1 && (
                      <span className="roadmap-node__needs-more">+{farNames.length - 1}</span>
                    )}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Tên ngắn cho chip "Cần": bỏ phần chú thích trong ngoặc. */
function shortTitle(title: string): string {
  return title.replace(/\s*\(.*\)\s*$/, '').trim() || title;
}

/** Chọn nút kế tiếp theo phím mũi tên dựa trên toạ độ đã bố trí. */
function pickNeighbor(nodes: LaidNode[], cur: LaidNode, key: string): LaidNode | null {
  const cx = cur.x;
  const nearestIn = (row: number) =>
    nodes
      .filter((n) => n.row === row)
      .sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0] ?? null;
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowRight': {
      const dir = key === 'ArrowRight' ? 1 : -1;
      return (
        nodes
          .filter((n) => n.row === cur.row && (n.x - cx) * dir > 0)
          .sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0] ?? null
      );
    }
    case 'ArrowDown':
      return nearestIn(cur.row + 1);
    case 'ArrowUp':
      return cur.row > 0 ? nearestIn(cur.row - 1) : null;
    case 'Home':
      return nodes[0] ?? null;
    case 'End':
      return nodes[nodes.length - 1] ?? null;
    default:
      return null;
  }
}
