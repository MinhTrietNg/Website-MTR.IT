import { useMemo, useRef, useState } from 'react';
import type { Problem } from '@/content/types';
import type { HintTier, HintTierKind, ProblemHints } from '@/content/practice-types';
import { useProblemHints } from '@/content/hints';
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

const TIER_LABEL: Record<HintTierKind, string> = {
  direction: 'Hướng đi',
  'key-idea': 'Ý chính',
  steps: 'Từng bước',
};

/**
 * Gợi ý bậc thang: tầng k+1 chỉ mở được sau tầng k; tầng đã mở vẫn hiện.
 * Bấm lại một tầng đã mở thì thu gọn từ tầng đó trở xuống.
 */
function TieredHints({ problemId, tiers }: { problemId: string; tiers: HintTier[] }) {
  // Số tầng đang mở (luôn là các tầng đầu tiên).
  const [shown, setShown] = useState(0);
  const firstBtn = useRef<HTMLButtonElement>(null);
  const baseId = `topic-hint-${problemId}`;
  const hideAll = () => {
    setShown(0);
    // Nút "Ẩn tất cả" biến mất: trả focus về nút tầng đầu để không lạc focus.
    firstBtn.current?.focus();
  };
  return (
    <div className="topic-problem__hint-wrap">
      <ol className="topic-problem__tiers" aria-label="Gợi ý theo từng tầng">
        {tiers.map((t, i) => {
          const open = i < shown;
          const locked = i > shown;
          const id = `${baseId}-${i}`;
          const label = `Gợi ý ${i + 1} — ${TIER_LABEL[t.kind] ?? t.kind}`;
          return (
            <li key={i} className="topic-problem__tier">
              <button
                ref={i === 0 ? firstBtn : undefined}
                type="button"
                className="topic-problem__tier-btn"
                aria-expanded={open}
                aria-controls={id}
                disabled={locked}
                title={locked ? `Mở gợi ý ${i} trước` : undefined}
                onClick={() => setShown(open ? i : i + 1)}
              >
                {open ? label : `Mở ${label.charAt(0).toLowerCase()}${label.slice(1)}`}
              </button>
              <p id={id} className="topic-problem__hint" hidden={!open}>
                <InlineText text={t.text} />
              </p>
            </li>
          );
        })}
      </ol>
      {shown > 0 && (
        <button type="button" className="topic-problem__hint-btn" onClick={hideAll}>
          Ẩn tất cả
        </button>
      )}
    </div>
  );
}

interface ProblemCardProps {
  p: Problem;
  hints?: ProblemHints;
  /** Đã nạp xong tệp gợi ý của chuyên đề (có thể không có mục cho bài này). */
  ready: boolean;
}

/** Thẻ một bài tập; xuất riêng để test việc chọn gợi ý ba tầng hay `hintVi`. */
export function ProblemCard({ p, hints, ready }: ProblemCardProps) {
  const [open, setOpen] = useState(false);
  const hintId = `topic-hint-${p.id}`;
  const tiers = hints?.tiers.filter((t) => t && typeof t.text === 'string') ?? [];
  return (
    <li className="topic-problem">
      <div className="topic-problem__head">
        <span className="topic-problem__source">{p.source}</span>
        <span className="topic-problem__tags">
          {hints?.recommended && <span className="topic-problem__rec">Nên làm</span>}
          <span className={`topic-problem__level topic-problem__level--${p.difficulty}`}>
            {LEVEL_LABEL[p.difficulty] ?? p.difficulty}
          </span>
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
      {/* Có gợi ý ba tầng thì bỏ hẳn hintVi cũ: hintVi hay nói thẳng tên thuật
          toán, hiện cạnh bậc thang là lộ đáp án. */}
      {!ready ? null : tiers.length > 0 ? (
        <TieredHints problemId={p.id} tiers={tiers} />
      ) : p.hintVi ? (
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
      ) : null}
    </li>
  );
}

interface ProblemListProps {
  problems: Problem[];
  /** Chuyên đề chứa các bài, để nạp gợi ý nhiều tầng (`<chuyên đề>/hints.json`). */
  subjectId: string;
}

/** Danh sách bài tập dạng thẻ, lọc theo độ khó. */
export default function ProblemList({ problems, subjectId }: ProblemListProps) {
  const [filter, setFilter] = useState<Filter>('all');
  // undefined khi đang nạp: thẻ tạm chưa hiện gợi ý, tránh nháy từ gợi ý cũ sang bậc thang.
  const hints = useProblemHints(subjectId);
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
          <ProblemCard key={p.id} p={p} hints={hints?.get(p.id)} ready={hints !== undefined} />
        ))}
      </ul>
    </div>
  );
}
