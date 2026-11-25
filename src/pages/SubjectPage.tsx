import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrderedTopics, getRoadmap } from '@/content';
import { getSubject } from '@/content/subjects';
import { useProgress } from '@/lib/progress';
import RoadmapLegend from '@/components/roadmap/RoadmapLegend';
import RoadmapList from '@/components/roadmap/RoadmapList';
import RoadmapTree from '@/components/roadmap/RoadmapTree';
import { indexTopics, statusOf } from '@/components/roadmap/model';
import './SubjectPage.css';

interface EmptyProps {
  title: string;
  text: string;
}

function RoadmapEmpty({ title, text }: EmptyProps) {
  return (
    <div className="container roadmap-page">
      <div className="roadmap-empty">
        <h1 className="roadmap-empty__title">{title}</h1>
        <p className="roadmap-empty__text">{text}</p>
        <Link to="/" className="roadmap-empty__link">
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}

export default function SubjectPage() {
  const { subjectId = '' } = useParams();
  const subject = getSubject(subjectId);
  const roadmap = useMemo(() => getRoadmap(subjectId), [subjectId]);
  const { done } = useProgress(subjectId);

  // Chủ đề nên học tiếp: chủ đề đang mở đầu tiên theo thứ tự học.
  const next = useMemo(() => {
    const byId = indexTopics(roadmap);
    return getOrderedTopics(subjectId).find(
      (t) => statusOf(t, byId, done) === 'open',
    );
  }, [roadmap, subjectId, done]);

  if (!subject) {
    return (
      <RoadmapEmpty
        title="Không tìm thấy chuyên đề"
        text="Đường dẫn có thể đã thay đổi. Hãy chọn một chuyên đề từ trang chủ."
      />
    );
  }
  if (subject.status === 'coming-soon') {
    return (
      <RoadmapEmpty
        title={subject.title}
        text="Chuyên đề này đang được biên soạn và sẽ sớm ra mắt."
      />
    );
  }
  if (roadmap.topics.length === 0) {
    return (
      <RoadmapEmpty
        title={subject.title}
        text="Lộ trình của chuyên đề này chưa có chủ đề nào."
      />
    );
  }

  const total = roadmap.topics.length;
  const doneCount = roadmap.topics.filter((t) => done.has(t.id)).length;
  const pct = Math.round((doneCount / total) * 100);

  return (
    <div className="container roadmap-page">
      <header className="roadmap-page__header">
        <p className="roadmap-page__eyebrow">Lộ trình chuyên đề</p>
        <h1 className="roadmap-page__title">{subject.title}</h1>
        {subject.tagline && <p className="roadmap-page__tagline">{subject.tagline}</p>}
        {subject.description && (
          <p className="roadmap-page__desc">{subject.description}</p>
        )}

        <div className="roadmap-page__progress-row">
          <div className="roadmap-progress">
            <div className="roadmap-progress__label">
              <span>Tiến độ</span>
              <span className="roadmap-progress__value">
                {doneCount}/{total} chủ đề · {pct}%
              </span>
            </div>
            <div
              className="roadmap-progress__track"
              role="progressbar"
              aria-label="Tiến độ chuyên đề"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={doneCount}
              aria-valuetext={`${doneCount} trên ${total} chủ đề`}
            >
              <div className="roadmap-progress__bar" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {next && (
            <Link to={`/hoc/${subjectId}/${next.id}`} className="roadmap-page__cta">
              <span className="roadmap-page__cta-label">
                {doneCount === 0 ? 'Bắt đầu' : 'Học tiếp'}
              </span>
              <span className="roadmap-page__cta-topic">{next.title}</span>
            </Link>
          )}
        </div>

        <RoadmapLegend />
      </header>

      <div className="roadmap-page__tree">
        <RoadmapTree subjectId={subjectId} roadmap={roadmap} done={done} />
      </div>
      <div className="roadmap-page__list">
        <RoadmapList subjectId={subjectId} roadmap={roadmap} done={done} />
      </div>
    </div>
  );
}
