import { Link } from 'react-router-dom';
import type { TopicMeta } from '@/content/types';
import DifficultyDots from '@/components/roadmap/DifficultyDots';
import StatusIcon from '@/components/roadmap/StatusIcon';
import InlineText from '@/components/topic/InlineText';
import Breadcrumb from '@/components/ui/Breadcrumb';
import LevelBadge from '@/components/ui/LevelBadge';
import { RELEVANCE_LABEL } from '@/lib/taxonomy';
import './TopicHeader.css';

interface TopicHeaderProps {
  subjectId: string;
  subjectTitle: string;
  stageLabel?: string;
  meta: TopicMeta;
  done: boolean;
  onToggleDone: () => void;
  /** Link tới tab Mô phỏng; chỉ có ở bài có mô phỏng. */
  simHref?: string;
}

/** Đầu trang chủ đề gọn: đường dẫn + thông số một hàng, tiêu đề, tóm tắt. */
export default function TopicHeader({
  subjectId,
  subjectTitle,
  stageLabel,
  meta,
  done,
  onToggleDone,
  simHref,
}: TopicHeaderProps) {
  const relevance = RELEVANCE_LABEL[meta.hsgRelevance];
  return (
    <header className="topic-head">
      <div className="topic-head__top">
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: '/' },
            { label: subjectTitle, to: `/hoc/${subjectId}` },
            { label: meta.title },
          ]}
        />
        <ul className="topic-head__meta" aria-label="Thông tin chủ đề">
          <li title="Kỳ thi thấp nhất cần chủ đề này">
            <span className="topic-head__k">Mức thi</span>
            <LevelBadge topic={meta} />
          </li>
          {meta.difficulty > 0 && (
            <li title={`Độ khó ${meta.difficulty} trên 5`}>
              <span className="topic-head__k">Độ khó</span>
              <DifficultyDots level={meta.difficulty} />
              <span className="topic-head__v">{meta.difficulty}/5</span>
            </li>
          )}
          {relevance && (
            <li title="Mức quan trọng của chủ đề với kỳ thi HSG">
              <span className="topic-head__k">Mức quan trọng</span>
              {relevance}
            </li>
          )}
          {meta.estimatedHours > 0 && (
            <li title="Thời gian học ước tính">
              <span className="topic-head__k">Thời lượng</span>~{meta.estimatedHours} giờ
            </li>
          )}
          {!simHref && (
            // Ghi rõ ngay từ đầu, không đợi học sinh mở link ?tab=mo-phong mới biết.
            <li title="Bài này chỉ có lý thuyết, code mẫu và bài tập">
              <span className="topic-head__nosim">Chưa có mô phỏng</span>
            </li>
          )}
        </ul>
      </div>

      <div className="topic-head__title-row">
        <h1 className="topic-head__title">{meta.title}</h1>
        {simHref && (
          <Link to={simHref} className="topic-head__sim">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M5 3.5v9l7-4.5z" fill="currentColor" />
            </svg>
            Xem mô phỏng từng bước
          </Link>
        )}
        <button
          type="button"
          className={done ? 'topic-head__done is-done' : 'topic-head__done'}
          aria-pressed={done}
          title={done ? 'Bỏ đánh dấu đã học' : 'Đánh dấu đã học'}
          onClick={onToggleDone}
        >
          <StatusIcon status={done ? 'done' : 'open'} size={16} />
          <span className="topic-head__done-text">{done ? 'Đã học' : 'Đánh dấu đã học'}</span>
        </button>
      </div>

      {meta.summary && (
        // Hiện đủ, không cắt dòng: điện thoại không có tooltip để đọc phần bị cắt.
        <p className="topic-head__summary">
          <InlineText text={meta.summary} />
        </p>
      )}
    </header>
  );
}
