import { Link } from 'react-router-dom';
import type { TopicMeta } from '@/content/types';
import './TopicProgress.css';

/** Số bài tối đa hiện trong danh sách; chặng dài thì lấy cửa sổ quanh bài đang học. */
const MAX_ITEMS = 6;

interface TopicProgressProps {
  subjectId: string;
  subjectTitle: string;
  /** Số bài đã học / tổng số bài của chuyên đề. */
  doneCount: number;
  total: number;
  /** Các bài cùng chặng với bài hiện tại (đã sắp thứ tự). */
  stageTopics: TopicMeta[];
  stageLabel?: string;
  currentId: string;
  isDone: (topicId: string) => boolean;
  /** `card`: thẻ ở cột phụ; `details`: khối thu gọn trên màn hình hẹp. */
  variant: 'card' | 'details';
}

/** Lấy tối đa MAX_ITEMS bài liên tiếp, bài hiện tại nằm gần giữa. */
function windowAround(list: TopicMeta[], currentId: string): TopicMeta[] {
  if (list.length <= MAX_ITEMS) return list;
  const i = Math.max(0, list.findIndex((t) => t.id === currentId));
  const start = Math.min(Math.max(0, i - Math.floor((MAX_ITEMS - 1) / 2)), list.length - MAX_ITEMS);
  return list.slice(start, start + MAX_ITEMS);
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path
        d="M4.6 8.2l2.2 2.2 4.6-4.7"
        fill="none"
        stroke="var(--accent-on)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function OpenIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** Thẻ tiến độ chuyên đề: thanh tiến độ, số bài đã học và các bài cùng chặng. */
export default function TopicProgress({
  subjectId,
  subjectTitle,
  doneCount,
  total,
  stageTopics,
  stageLabel,
  currentId,
  isDone,
  variant,
}: TopicProgressProps) {
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  const items = windowAround(stageTopics, currentId);

  const barProps = {
    role: 'progressbar',
    'aria-valuemin': 0,
    'aria-valuemax': total,
    'aria-valuenow': doneCount,
    'aria-label': `Tiến độ chuyên đề ${subjectTitle}`,
  } as const;

  // Khối thu gọn đã có thanh và số đếm ở dòng tóm tắt nên thân chỉ còn danh sách bài.
  const body = (
    <>
      {variant === 'card' && (
        <>
          <div className="topic-progress__bar" {...barProps}>
            <span className="topic-progress__fill" style={{ width: `${pct}%` }} />
          </div>
          <p className="topic-progress__count">
            {doneCount}/{total} bài đã học
          </p>
        </>
      )}
      {items.length > 0 && (
        <>
          {stageLabel && <p className="topic-progress__stage">{stageLabel}</p>}
          <ol className="topic-progress__list">
            {items.map((t) => {
              const done = isDone(t.id);
              const current = t.id === currentId;
              return (
                <li
                  key={t.id}
                  className={[
                    'topic-progress__item',
                    done ? 'is-done' : '',
                    current ? 'is-current' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <Link
                    to={`/hoc/${subjectId}/${t.id}`}
                    aria-current={current ? 'page' : undefined}
                    title={t.title}
                  >
                    <span className="topic-progress__mark">
                      {done ? <CheckIcon /> : <OpenIcon />}
                    </span>
                    <span className="topic-progress__name">{t.title}</span>
                    {done && <span className="visually-hidden"> (đã học)</span>}
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </>
  );

  if (variant === 'details') {
    return (
      <details className="topic-progress topic-progress--details">
        <summary className="topic-progress__summary">
          <span className="topic-progress__title">Tiến độ</span>
          <span className="topic-progress__summary-count">
            {doneCount}/{total} bài
          </span>
          <span className="topic-progress__mini" {...barProps}>
            <span className="topic-progress__fill" style={{ width: `${pct}%` }} />
          </span>
        </summary>
        <div className="topic-progress__body">{body}</div>
      </details>
    );
  }

  return (
    <section className="topic-progress" aria-labelledby="tien-do-chuyen-de">
      <h2 id="tien-do-chuyen-de" className="topic-progress__title">
        Tiến độ chuyên đề
      </h2>
      {body}
    </section>
  );
}
