import { Link } from 'react-router-dom';
import type { TopicMeta } from '@/content/types';
import DifficultyDots from '@/components/roadmap/DifficultyDots';
import RelevanceBadge from '@/components/roadmap/RelevanceBadge';
import StatusIcon from '@/components/roadmap/StatusIcon';
import './TopicHeader.css';

interface TopicHeaderProps {
  subjectId: string;
  subjectTitle: string;
  stageLabel?: string;
  meta: TopicMeta;
  done: boolean;
  onToggleDone: () => void;
}

/** Breadcrumb, tiêu đề và thông số nhanh của chủ đề. */
export default function TopicHeader({
  subjectId,
  subjectTitle,
  stageLabel,
  meta,
  done,
  onToggleDone,
}: TopicHeaderProps) {
  const time = meta.complexity?.time?.trim();
  const space = meta.complexity?.space?.trim();
  return (
    <header className="topic-header">
      <nav className="topic-breadcrumb" aria-label="Đường dẫn">
        <ol>
          <li>
            <Link to="/">Trang chủ</Link>
          </li>
          <li>
            <Link to={`/hoc/${subjectId}`}>{subjectTitle}</Link>
          </li>
          <li aria-current="page">{meta.title}</li>
        </ol>
      </nav>

      {stageLabel && <p className="topic-header__stage">{stageLabel}</p>}
      <div className="topic-header__title-row">
        <h1 className="topic-header__title">{meta.title}</h1>
        <button
          type="button"
          className={done ? 'topic-header__done is-done' : 'topic-header__done'}
          aria-pressed={done}
          onClick={onToggleDone}
        >
          <StatusIcon status={done ? 'done' : 'open'} size={16} />
          {done ? 'Đã học' : 'Đánh dấu đã học'}
        </button>
      </div>
      {meta.summary && <p className="topic-header__summary">{meta.summary}</p>}

      <dl className="topic-header__facts">
        <div className="topic-header__fact">
          <dt>Độ khó</dt>
          <dd>
            <DifficultyDots level={meta.difficulty} />
          </dd>
        </div>
        <div className="topic-header__fact">
          <dt>Mức HSG</dt>
          <dd>
            <RelevanceBadge value={meta.hsgRelevance} />
          </dd>
        </div>
        {meta.estimatedHours > 0 && (
          <div className="topic-header__fact">
            <dt>Thời lượng</dt>
            <dd className="topic-header__mono">~{meta.estimatedHours} giờ</dd>
          </div>
        )}
        {time && (
          <div className="topic-header__fact">
            <dt>Thời gian</dt>
            <dd className="topic-header__mono">{time}</dd>
          </div>
        )}
        {space && (
          <div className="topic-header__fact">
            <dt>Bộ nhớ</dt>
            <dd className="topic-header__mono">{space}</dd>
          </div>
        )}
      </dl>
    </header>
  );
}
