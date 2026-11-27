import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAllProgress } from '@/lib/progress';
import { groupByTrack, orderedSubjects, padNo } from '@/lib/taxonomy';
import './TrackRoadmap.css';

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Lộ trình tổng: các chuyên đề theo track Nền tảng → Cốt lõi → Nâng cao và `order`. */
export default function TrackRoadmap() {
  const groups = useMemo(() => groupByTrack(orderedSubjects()), []);
  const getDone = useAllProgress();

  if (groups.length === 0) {
    return <p className="track-empty">Các chuyên đề đang được biên soạn.</p>;
  }

  return (
    <ol className="track-roadmap">
      {groups.map(({ track, items }) => (
        <li key={track.id} className="track-col" aria-labelledby={`track-${track.id}`}>
          <header className="track-col__head">
            <h3 id={`track-${track.id}`} className="track-col__pill">
              {track.label}
            </h3>
            <p className="track-col__desc">{track.desc}</p>
          </header>
          <ul className="track-col__list">
            {items.map((o) => {
              const s = o.subject;
              const body = (
                <>
                  <span className="track-card__no">{padNo(o.no)}</span>
                  <span className="track-card__glyph" aria-hidden="true">
                    {s.glyph}
                  </span>
                  <span className="track-card__text">
                    <span className="track-card__name">{s.title}</span>
                    {o.open ? (
                      <TrackMeta count={o.topicCount} done={getDone(s.id).size} />
                    ) : (
                      <span className="track-card__meta">Sắp có</span>
                    )}
                  </span>
                </>
              );
              return (
                <li key={s.id}>
                  {o.open ? (
                    <Link to={`/hoc/${s.id}`} className="track-card" title={s.tagline}>
                      {body}
                      <span className="track-card__go">
                        <ArrowIcon />
                      </span>
                    </Link>
                  ) : (
                    <div className="track-card is-soon">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function TrackMeta({ count, done }: { count: number; done: number }) {
  const pct = count ? Math.round((Math.min(done, count) / count) * 100) : 0;
  return (
    <span className="track-card__meta">
      {count} chủ đề · {pct}%
      <span className="track-card__bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}
