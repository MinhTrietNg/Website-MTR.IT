import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getOrderedTopics, getRoadmap } from '@/content';
import { getSubject } from '@/content/subjects';
import type { Subject } from '@/content/types';
import { useProgress } from '@/lib/progress';
import { inferLevel, LEVEL_LABEL, LEVEL_TITLE, type LevelId } from '@/lib/taxonomy';
import RoadmapStages from '@/components/roadmap/RoadmapStages';
import StarIcon from '@/components/roadmap/StarIcon';
import Breadcrumb from '@/components/ui/Breadcrumb';
import './SubjectPage.css';

const LEVELS: LevelId[] = ['thcs', 'thpt', 'voi'];
const LEVEL_PARAM = 'muc';

/**
 * Phần chuyên đề chưa dạy, nếu dữ liệu có. Trường tuỳ chọn, chưa khai báo trong
 * `Subject` nên đọc qua kiểu mở rộng và chỉ nhận chuỗi khác rỗng.
 */
function outOfScopeOf(subject: Subject): string | undefined {
  const v = (subject as Subject & { outOfScope?: unknown }).outOfScope;
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

function RoadmapEmpty({ title, text }: { title: string; text: string }) {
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
  const [params, setParams] = useSearchParams();
  const [descOpen, setDescOpen] = useState(false);
  const rawLevel = params.get(LEVEL_PARAM);
  const level: LevelId | null = LEVELS.find((l) => l === rawLevel) ?? null;

  // Đúng một chủ đề "Học tiếp": chủ đề chưa học đầu tiên theo thứ tự học.
  const next = useMemo(
    () => getOrderedTopics(subjectId).find((t) => !done.has(t.id)),
    [subjectId, done],
  );

  // Tiêu đề tab theo chuyên đề; rời trang thì trả lại tiêu đề gốc.
  const subjectTitle = subject?.title;
  useEffect(() => {
    if (!subjectTitle) return;
    const prev = document.title;
    document.title = `${subjectTitle} · MTR.IT`;
    return () => {
      document.title = prev;
    };
  }, [subjectTitle]);

  const counts = useMemo(() => {
    const c: Record<LevelId, number> = { thcs: 0, thpt: 0, voi: 0 };
    roadmap.topics.forEach((t) => {
      c[inferLevel(t)] += 1;
    });
    return c;
  }, [roadmap]);

  if (!subject) {
    return (
      <RoadmapEmpty
        title="Không tìm thấy chuyên đề"
        text="Đường dẫn có thể đã thay đổi. Hãy chọn một chuyên đề từ menu Chuyên đề."
      />
    );
  }
  if (subject.status === 'coming-soon' || roadmap.topics.length === 0) {
    return (
      <RoadmapEmpty
        title={subject.title}
        text="Chuyên đề này đang được biên soạn và sẽ sớm có chủ đề đầu tiên."
      />
    );
  }

  const total = roadmap.topics.length;
  const doneCount = roadmap.topics.filter((t) => done.has(t.id)).length;
  const pct = Math.round((doneCount / total) * 100);
  const shown = level ? counts[level] : total;
  const outOfScope = outOfScopeOf(subject);

  const setLevel = (l: LevelId | null) => {
    setParams(
      (p) => {
        if (l) p.set(LEVEL_PARAM, l);
        else p.delete(LEVEL_PARAM);
        return p;
      },
      { replace: true },
    );
  };

  return (
    <div className="container roadmap-page">
      <header className="roadmap-page__header">
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: subject.title }]} />
        <h1 className="roadmap-page__title">{subject.title}</h1>
        {subject.tagline && <p className="roadmap-page__tagline">{subject.tagline}</p>}
        {subject.description && (
          <div className="roadmap-page__desc-wrap">
            <p
              id="mo-ta-chuyen-de"
              className={descOpen ? 'roadmap-page__desc is-open' : 'roadmap-page__desc'}
            >
              {subject.description}
            </p>
            <button
              type="button"
              className="roadmap-page__more"
              aria-expanded={descOpen}
              aria-controls="mo-ta-chuyen-de"
              onClick={() => setDescOpen((o) => !o)}
            >
              {descOpen ? 'Thu gọn' : 'Xem thêm'}
            </button>
          </div>
        )}
        {outOfScope && (
          <p className="roadmap-page__scope">
            <span className="roadmap-page__scope-k">Ngoài phạm vi hiện tại:</span> {outOfScope}
          </p>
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
                <StarIcon /> {doneCount === 0 ? 'Bắt đầu' : 'Học tiếp'}
              </span>
              <span className="roadmap-page__cta-topic">{next.title}</span>
            </Link>
          )}
        </div>
      </header>

      <div className="roadmap-toolbar">
        <div className="roadmap-filter" role="group" aria-label="Lọc theo mức">
          <span className="roadmap-filter__label">Mức</span>
          <button
            type="button"
            className="roadmap-filter__btn"
            aria-pressed={level === null}
            onClick={() => setLevel(null)}
          >
            Tất cả <span className="roadmap-filter__count">{total}</span>
          </button>
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              className="roadmap-filter__btn"
              aria-pressed={level === l}
              title={LEVEL_TITLE[l]}
              disabled={counts[l] === 0}
              onClick={() => setLevel(level === l ? null : l)}
            >
              {LEVEL_LABEL[l]} <span className="roadmap-filter__count">{counts[l]}</span>
            </button>
          ))}
        </div>
        <p className="roadmap-toolbar__shown" aria-live="polite">
          {level
            ? `Nổi bật ${shown}/${total} chủ đề mức ${LEVEL_LABEL[level]}; chủ đề khác vẫn giữ chỗ để thấy mạch tiên quyết.`
            : `${total} chủ đề`}
        </p>
      </div>
      <ul className="roadmap-legend" aria-label="Chú giải">
        <li>
          <span className="roadmap-legend__done" aria-hidden="true">✓</span> Đã học
        </li>
        <li>
          <span className="roadmap-legend__mark" aria-hidden="true">
            <StarIcon />
          </span>{' '}
          Học tiếp
        </li>
        <li>
          <span className="roadmap-legend__todo" aria-hidden="true" /> Chưa học
        </li>
        <li>
          <span className="roadmap-legend__sim">Mô phỏng</span> có chạy code từng bước
        </li>
        <li>
          <span className="roadmap-legend__level">THCS</span> mức thi
        </li>
        <li className="roadmap-legend__hover">
          Rê chuột hoặc Tab vào thẻ: nét liền là bài học trước, nét đứt là bài học sau
        </li>
      </ul>

      <RoadmapStages
        subjectId={subjectId}
        roadmap={roadmap}
        done={done}
        level={level}
        nextId={next?.id}
      />
    </div>
  );
}
