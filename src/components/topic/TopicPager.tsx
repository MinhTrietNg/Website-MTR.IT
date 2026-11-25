import { Link } from 'react-router-dom';
import type { TopicMeta } from '@/content/types';
import './TopicPager.css';

interface TopicPagerProps {
  subjectId: string;
  prev?: TopicMeta;
  next?: TopicMeta;
}

/** Điều hướng bài trước / bài tiếp theo thứ tự học. */
export default function TopicPager({ subjectId, prev, next }: TopicPagerProps) {
  if (!prev && !next) return null;
  return (
    <nav className="topic-pager" aria-label="Chuyển bài">
      {prev ? (
        <Link to={`/hoc/${subjectId}/${prev.id}`} className="topic-pager__link">
          <span className="topic-pager__dir">← Bài trước</span>
          <span className="topic-pager__title">{prev.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          to={`/hoc/${subjectId}/${next.id}`}
          className="topic-pager__link topic-pager__link--next"
        >
          <span className="topic-pager__dir">Bài tiếp →</span>
          <span className="topic-pager__title">{next.title}</span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
