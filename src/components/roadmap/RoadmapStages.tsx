import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Roadmap } from '@/content/types';
import { hasVisualization } from '@/visualizer/registry';
import { useMediaQuery } from '@/lib/media';
import { inferLevel, LEVEL_LABEL, type LevelId } from '@/lib/taxonomy';
import DifficultyDots from './DifficultyDots';
import StarIcon from './StarIcon';
import StatusIcon from './StatusIcon';
import { groupByStage, indexTopics, STATUS_LABEL, statusOf, validPrereqs } from './model';
import './RoadmapStages.css';

interface RoadmapStagesProps {
  subjectId: string;
  roadmap: Roadmap;
  done: Set<string>;
  /** Mức đang lọc; null = tất cả. Thẻ ngoài mức đổi màu nhạt, không biến mất. */
  level: LevelId | null;
  /** Chủ đề duy nhất được đánh dấu "Học tiếp" (kèm ngôi sao). */
  nextId?: string;
}

interface Wire {
  key: string;
  d: string;
  kind: 'prev' | 'next';
}

/** Đường cong nối hai thẻ: xuống dưới nếu đích ở hàng sau, sang phải nếu cùng hàng. */
function wirePath(a: DOMRect, b: DOMRect, o: DOMRect): string {
  if (a.bottom <= b.top + 1) {
    const x1 = a.left + a.width / 2 - o.left;
    const y1 = a.bottom - o.top;
    const x2 = b.left + b.width / 2 - o.left;
    const y2 = b.top - o.top;
    const my = (y1 + y2) / 2;
    return `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`;
  }
  const leftToRight = a.right <= b.left;
  const x1 = (leftToRight ? a.right : a.left) - o.left;
  const y1 = a.top + a.height / 2 - o.top;
  const x2 = (leftToRight ? b.left : b.right) - o.left;
  const y2 = b.top + b.height / 2 - o.top;
  const mx = (x1 + x2) / 2;
  return `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
}

/**
 * Lộ trình theo chặng: mỗi chặng một hàng lưới (cột tiêu đề | lưới thẻ), thẻ
 * nằm trong luồng nên không đè nhau. Quan hệ cây hiện khi hover/focus một thẻ:
 * tô viền thẻ trước/sau và vẽ đường nối trên một lớp SVG không nhận chuột.
 */
export default function RoadmapStages({
  subjectId,
  roadmap,
  done,
  level,
  nextId,
}: RoadmapStagesProps) {
  const groups = useMemo(() => groupByStage(roadmap), [roadmap]);
  const byId = useMemo(() => indexTopics(roadmap), [roadmap]);
  const nextOf = useMemo(() => {
    const m = new Map<string, string[]>();
    roadmap.topics.forEach((t) =>
      validPrereqs(t, byId).forEach((p) => m.set(p, [...(m.get(p) ?? []), t.id])),
    );
    return m;
  }, [roadmap, byId]);

  const canHover = useMediaQuery('(hover: hover)');
  const drawWires = !useMediaQuery('(max-width: 767px)');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [wires, setWires] = useState<Wire[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  const active = activeId ? byId.get(activeId) : undefined;
  const prevIds = useMemo(
    () => new Set(active ? validPrereqs(active, byId) : []),
    [active, byId],
  );
  const nextIds = useMemo(() => new Set(activeId ? nextOf.get(activeId) ?? [] : []), [activeId, nextOf]);

  const measure = useCallback(() => {
    const root = rootRef.current;
    if (!root || !activeId || !drawWires) {
      setWires([]);
      return;
    }
    const o = root.getBoundingClientRect();
    const rect = (id: string) =>
      root.querySelector<HTMLElement>(`[data-topic="${CSS.escape(id)}"]`)?.getBoundingClientRect();
    const me = rect(activeId);
    if (!me) return setWires([]);
    const out: Wire[] = [];
    prevIds.forEach((p) => {
      const r = rect(p);
      if (r) out.push({ key: `p-${p}`, d: wirePath(r, me, o), kind: 'prev' });
    });
    nextIds.forEach((n) => {
      const r = rect(n);
      if (r) out.push({ key: `n-${n}`, d: wirePath(me, r, o), kind: 'next' });
    });
    setWires(out);
  }, [activeId, prevIds, nextIds, drawWires]);

  // Toạ độ tương đối với khung lộ trình nên cuộn trang không đổi; chỉ đo lại khi đổi cỡ.
  useLayoutEffect(() => {
    measure();
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(root);
    return () => ro.disconnect();
  }, [measure]);

  const enter = (id: string) => setActiveId(id);
  const leave = (id: string) => setActiveId((cur) => (cur === id ? null : cur));

  return (
    <div ref={rootRef} className={activeId ? 'rm-root has-active' : 'rm-root'}>
      <ol className="rm-stages">
        {groups.map((g) => {
          // Trong chặng: theo thứ tự học (`order`).
          const topics = [...g.topics].sort((a, b) => a.order - b.order);
          const doneIn = topics.filter((t) => done.has(t.id)).length;
          const match = level ? topics.filter((t) => inferLevel(t) === level).length : topics.length;
          return (
            <li key={g.stage.id} className="rm-stage" aria-labelledby={`rm-stage-${g.stage.id}`}>
              <span className="rm-stage__dot" aria-hidden="true">
                {g.index}
              </span>
              <header className="rm-stage__head">
                <p className="rm-stage__no">
                  Chặng {g.index} · {doneIn}/{topics.length}
                </p>
                <h2 id={`rm-stage-${g.stage.id}`} className="rm-stage__title">
                  {g.stage.title}
                </h2>
                {g.stage.goal && (
                  <p className="rm-stage__goal">
                    {g.stage.goal}
                  </p>
                )}
                {/* Luôn chiếm một dòng để bật/tắt bộ lọc không đổi bố cục */}
                <p className="rm-stage__match">
                  {level ? `${match} chủ đề mức ${LEVEL_LABEL[level]}` : `${topics.length} chủ đề`}
                </p>
              </header>
              <ul className="rm-stage__cards">
                {topics.map((t) => {
                  const status = statusOf(t, byId, done);
                  const lvl = inferLevel(t);
                  const out = level !== null && lvl !== level;
                  const need = validPrereqs(t, byId).filter((p) => !done.has(p));
                  const needNames = need.map((p) => byId.get(p)?.title ?? p);
                  const rel =
                    t.id === activeId
                      ? 'is-active'
                      : prevIds.has(t.id)
                        ? 'is-prev'
                        : nextIds.has(t.id)
                          ? 'is-next'
                          : '';
                  // Giao diện chỉ có hai trạng thái: đã học / chưa học (không ổ khoá).
                  const mark = t.id === nextId;
                  const cls = [
                    'rm-card',
                    status === 'done' ? 'is-done' : 'is-todo',
                    mark ? 'is-mark' : '',
                    out ? 'is-out' : '',
                    rel,
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <li key={t.id}>
                      <Link
                        to={`/hoc/${subjectId}/${t.id}`}
                        className={cls}
                        data-topic={t.id}
                        data-mark={mark ? 'next' : undefined}
                        aria-label={`${t.title}. ${STATUS_LABEL[status]}. Mức ${LEVEL_LABEL[lvl]}${
                          out && level ? ` (ngoài mức ${LEVEL_LABEL[level]})` : ''
                        }${needNames.length ? `. Cần học trước: ${needNames.join(', ')}` : ''}`}
                        onPointerEnter={canHover ? () => enter(t.id) : undefined}
                        onPointerLeave={canHover ? () => leave(t.id) : undefined}
                        onFocus={() => enter(t.id)}
                        onBlur={() => leave(t.id)}
                      >
                        <span className="rm-card__top">
                          <span className="rm-card__status">
                            <StatusIcon status={status} size={14} />
                          </span>
                          <span className="rm-card__title">{t.title}</span>
                        </span>
                        <span className="rm-card__meta">
                          <DifficultyDots level={t.difficulty} />
                          <span className={`rm-card__level rm-card__level--${lvl}`}>
                            {LEVEL_LABEL[lvl]}
                          </span>
                          {hasVisualization(t.id) && (
                            <span className="rm-card__viz" aria-label="Có mô phỏng code từng bước">
                              Mô phỏng
                            </span>
                          )}
                        </span>
                        {mark && (
                          <span className="rm-card__mark">
                            <StarIcon /> Học tiếp
                          </span>
                        )}
                        {!mark && status !== 'done' && needNames.length > 0 && (
                          <span className="rm-card__need">
                            Cần: {needNames[0]}
                            {needNames.length > 1 ? ` +${needNames.length - 1}` : ''}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
      {drawWires && wires.length > 0 && (
        <svg className="rm-wires" aria-hidden="true">
          <defs>
            <marker id="rm-arrow-prev" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8"
              markerHeight="8" orient="auto">
              <path d="M0 0L8 4L0 8z" className="rm-wires__head--prev" />
            </marker>
            <marker id="rm-arrow-next" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8"
              markerHeight="8" orient="auto">
              <path d="M0 0L8 4L0 8z" className="rm-wires__head--next" />
            </marker>
          </defs>
          {wires.map((w) => (
            <path
              key={w.key}
              d={w.d}
              className={`rm-wires__path rm-wires__path--${w.kind}`}
              markerEnd={`url(#rm-arrow-${w.kind})`}
            />
          ))}
        </svg>
      )}
    </div>
  );
}
