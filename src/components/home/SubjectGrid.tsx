import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAllProgress } from '@/lib/progress';
import { orderedSubjects, TRACKS } from '@/lib/taxonomy';
import { Reveal } from '@/components/ui/Reveal';
import SubjectIcon from './SubjectIcon';
import './SubjectGrid.css';

const TRACK_LABEL = Object.fromEntries(TRACKS.map((t) => [t.id, t.label]));

/** Lưới thẻ chuyên đề theo đường học: icon, tên, một dòng mô tả, số chủ đề, tiến độ. */
export default function SubjectGrid() {
  const list = useMemo(() => orderedSubjects(), []);
  const getDone = useAllProgress();

  if (list.length === 0) {
    return <p className="subject-grid__empty">Các chuyên đề đang được biên soạn.</p>;
  }

  return (
    <ul className="subject-grid">
      {list.map((o, i) => {
        const s = o.subject;
        const done = o.open ? Math.min(getDone(s.id).size, o.topicCount) : 0;
        const pct = o.topicCount ? Math.round((done / o.topicCount) * 100) : 0;
        const body = (
          <>
            <span
              className={`subject-card__glyph${i % 2 ? ' subject-card__glyph--2' : ''}`}
            >
              <SubjectIcon id={s.id} />
            </span>
            <h3 className="subject-card__name">{s.title}</h3>
            <p className="subject-card__desc">{s.tagline}</p>
            <span className="subject-card__meta">
              {o.open ? `${o.topicCount} chủ đề` : 'Sắp có'} · {TRACK_LABEL[o.track]}
            </span>
            {done > 0 && (
              <span className="subject-card__progress">
                <span className="subject-card__bar" aria-hidden="true">
                  <span style={{ width: `${pct}%` }} />
                </span>
                <span className="subject-card__done">
                  Đã học {done}/{o.topicCount}
                </span>
              </span>
            )}
          </>
        );
        return (
          <Reveal as="li" key={s.id} delay={(i % 4) as 0 | 1 | 2 | 3}>
            {o.open ? (
              <Link to={`/hoc/${s.id}`} className="subject-card">
                {body}
              </Link>
            ) : (
              <div className="subject-card is-soon">{body}</div>
            )}
          </Reveal>
        );
      })}
    </ul>
  );
}
