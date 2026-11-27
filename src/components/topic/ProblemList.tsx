import { useMemo, useState } from 'react';
import type { Problem } from '@/content/types';
import InlineText from './InlineText';
import './ProblemList.css';

type Level = Problem['difficulty'];
type Filter = Level | 'all';

const LEVEL_LABEL: Record<Level, string> = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
};
const LEVELS: Level[] = ['easy', 'medium', 'hard'];

function ProblemCard({ p }: { p: Problem }) {
  const [open, setOpen] = useState(false);
  const hintId = `topic-hint-${p.id}`;
  return (
    <li className="topic-problem">
      <div className="topic-problem__head">
        <span className="topic-problem__source">{p.source}</span>
        <span className={`topic-problem__level topic-problem__level--${p.difficulty}`}>
          {LEVEL_LABEL[p.difficulty] ?? p.difficulty}
        </span>
      </div>
      <h3 className="topic-problem__title">
        {p.url ? (
          <a href={p.url} target="_blank" rel="noopener noreferrer">
            {p.title}
            <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
              <path
                d="M6 3h7v7M13 3 5 11"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="topic-problem__sr">(mở tab mới)</span>
          </a>
        ) : (
          p.title
        )}
      </h3>
      {p.verified === false && (
        <p className="topic-problem__unverified">
          Chưa xác minh đường dẫn: nếu link không mở được, hãy tìm theo tên bài trên trang
          nguồn.
        </p>
      )}
      {p.summaryVi && (
        <p className="topic-problem__summary">
          <InlineText text={p.summaryVi} />
        </p>
      )}
      {p.hintVi && (
        <div className="topic-problem__hint-wrap">
          <button
            type="button"
            className="topic-problem__hint-btn"
            aria-expanded={open}
            aria-controls={hintId}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Ẩn gợi ý' : 'Xem gợi ý'}
          </button>
          <p id={hintId} className="topic-problem__hint" hidden={!open}>
            <InlineText text={p.hintVi} />
          </p>
        </div>
      )}
    </li>
  );
}

interface ProblemListProps {
  problems: Problem[];
}

/** Danh sách bài tập dạng thẻ, lọc theo độ khó. */
export default function ProblemList({ problems }: ProblemListProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const counts = useMemo(() => {
    const c: Record<Level, number> = { easy: 0, medium: 0, hard: 0 };
    problems.forEach((p) => {
      if (p.difficulty in c) c[p.difficulty] += 1;
    });
    return c;
  }, [problems]);
  const shown = filter === 'all' ? problems : problems.filter((p) => p.difficulty === filter);
  // Luôn đủ 4 lựa chọn để vị trí nút không đổi giữa các bài; mức 0 bài thì tắt.
  const options: { value: Filter; label: string; n: number }[] = [
    { value: 'all', label: 'Tất cả', n: problems.length },
    ...LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l], n: counts[l] })),
  ];

  return (
    <div className="topic-problems">
      {problems.length > 1 && (
        <div className="topic-problems__filter" role="group" aria-label="Lọc theo độ khó">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              className="topic-problems__chip"
              aria-pressed={filter === o.value}
              disabled={o.n === 0}
              onClick={() => setFilter(o.value)}
            >
              {o.label}
              <span className="topic-problems__chip-n">{o.n}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="topic-problems__grid">
        {shown.map((p) => (
          <ProblemCard key={p.id} p={p} />
        ))}
      </ul>
    </div>
  );
}
