import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { Roadmap } from '@/content/types';
import { hasVisualization } from '@/visualizer/registry';
import DifficultyDots from './DifficultyDots';
import RelevanceBadge from './RelevanceBadge';
import StatusIcon, { VizIcon } from './StatusIcon';
import { groupByStage, indexTopics, STATUS_LABEL, statusOf, validPrereqs } from './model';
import './RoadmapList.css';

interface RoadmapListProps {
  subjectId: string;
  roadmap: Roadmap;
  done: Set<string>;
}

/** Roadmap dạng danh sách dọc theo stage, dùng cho màn hình hẹp. */
export default function RoadmapList({ subjectId, roadmap, done }: RoadmapListProps) {
  const byId = useMemo(() => indexTopics(roadmap), [roadmap]);
  const groups = useMemo(() => groupByStage(roadmap), [roadmap]);

  return (
    <div className="roadmap-list">
      {groups.map((g) => {
        const n = g.topics.filter((t) => done.has(t.id)).length;
        return (
          <section key={g.stage.id} className="roadmap-list__stage">
            <header className="roadmap-list__head">
              <span className="roadmap-list__index">Giai đoạn {g.index}</span>
              <h3 className="roadmap-list__title">{g.stage.title}</h3>
              <span className="roadmap-list__count">
                {n}/{g.topics.length}
              </span>
            </header>
            {g.stage.goal && <p className="roadmap-list__goal">{g.stage.goal}</p>}
            <ol className="roadmap-list__items">
              {g.topics.map((t) => {
                const st = statusOf(t, byId, done);
                const missing = validPrereqs(t, byId)
                  .filter((p) => !done.has(p))
                  .map((p) => byId.get(p)?.title ?? p);
                return (
                  <li key={t.id} className={`roadmap-list__item roadmap-list__item--${st}`}>
                    <Link
                      to={`/hoc/${subjectId}/${t.id}`}
                      className="roadmap-list__link"
                      aria-label={`${t.title}. ${STATUS_LABEL[st]}.`}
                    >
                      <span className="roadmap-list__marker">
                        <StatusIcon status={st} size={16} />
                      </span>
                      <span className="roadmap-list__body">
                        <span className="roadmap-list__name">{t.title}</span>
                        <span className="roadmap-list__meta">
                          <DifficultyDots level={t.difficulty} />
                          <RelevanceBadge value={t.hsgRelevance} />
                          {hasVisualization(t.id) && (
                            <span className="roadmap-list__viz">
                              <VizIcon />
                              Mô phỏng
                            </span>
                          )}
                        </span>
                        {st === 'locked' && missing.length > 0 && (
                          <span className="roadmap-list__need">
                            Cần học trước: {missing.join(', ')}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
