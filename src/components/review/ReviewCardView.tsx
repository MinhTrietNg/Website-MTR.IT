import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import InlineText from '@/components/topic/InlineText';
import { topicHref, type IndexedTopic } from '@/components/progress/topicIndex';
import { MISTAKE_KIND_LABELS, MISTAKE_SOURCE_LABELS } from '@/lib/progressSummary';
import {
  checkQuestion,
  choiceStatus,
  initialQuizState,
  selectChoice,
} from '@/lib/quiz';
import {
  GRADE_LABELS,
  allowedGrades,
  describeDue,
  sameDueForAll,
  type MistakeItem,
  type QuestionItem,
  type ReviewItem,
} from '@/lib/review';
import { gradeCard, type ReviewGrade } from '@/lib/store';
import '@/components/topic/TopicQuiz.css';
import './ReviewCardView.css';

function CheckIcon() {
  return (
    <svg className="topic-quiz__icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg className="topic-quiz__icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="2.4" />
    </svg>
  );
}

const CHOICE_NOTE = {
  correct: 'em chọn, đúng',
  wrong: 'em chọn, sai',
  answer: 'đáp án đúng',
} as const;
type NoteKey = keyof typeof CHOICE_NOTE;

interface GradeBarProps {
  item: ReviewItem;
  now: number;
  /** Vừa trả lời sai câu trắc nghiệm của thẻ: không cho chọn "Nhớ rõ". */
  answeredWrong?: boolean;
  onGrade: (grade: ReviewGrade) => void;
}

/**
 * Các nút tự đánh giá, mỗi nút ghi rõ lần ôn kế. Phím số theo thứ tự nút chọn
 * nhanh. Khi hiện ra, tiêu điểm chuyển tới câu hỏi của nhóm để bàn phím đi
 * tiếp từ đây.
 */
function GradeBar({ item, now, answeredWrong = false, onGrade }: GradeBarProps) {
  const uid = useId();
  const grades = allowedGrades(answeredWrong);
  const sameDue = sameDueForAll(item.card, grades, now);
  const headRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
    headRef.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT') return;
      const grade = grades[Number(e.key) - 1];
      if (!grade) return;
      e.preventDefault();
      onGrade(grade);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onGrade, grades]);

  return (
    <div className="rv-grade" role="group" aria-labelledby={`${uid}-q`}>
      <p id={`${uid}-q`} ref={headRef} tabIndex={-1} className="rv-grade__q">
        Em nhớ thẻ này đến đâu?
      </p>
      {answeredWrong && (
        <p className="rv-grade__hint">
          Em vừa trả lời sai nên chưa chọn được “{GRADE_LABELS.good}”.
        </p>
      )}
      {sameDue && grades.length > 1 && (
        <p className="rv-grade__hint">
          Lần này mức nào cũng hẹn {describeDue(gradeCard(item.card, grades[0], now).dueAt, now)};
          lựa chọn của em quyết định lần sau nữa.
        </p>
      )}
      <div className="rv-grade__btns" data-count={grades.length}>
        {grades.map((g, k) => (
          <button
            key={g}
            type="button"
            className={`pp-btn rv-grade__btn rv-grade__btn--${g}`}
            onClick={() => onGrade(g)}
          >
            <span className="rv-grade__label">{GRADE_LABELS[g]}</span>
            <span className="rv-grade__when">
              ôn lại {describeDue(gradeCard(item.card, g, now).dueAt, now)}
            </span>
            <span className="rv-grade__key" aria-hidden="true">
              phím {k + 1}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

interface FaceProps<T extends ReviewItem> {
  item: T;
  step: string;
  topic: IndexedTopic | undefined;
  now: number;
  onGrade: (grade: ReviewGrade) => void;
}

/** Thẻ câu hỏi cuối bài: trả lời lại, bấm "Kiểm tra" rồi mới thấy giải thích. */
function QuestionFace({ item, step, topic, now, onGrade }: FaceProps<QuestionItem>) {
  const uid = useId();
  const [state, setState] = useState(() => initialQuizState(1));
  const legendRef = useRef<HTMLLegendElement>(null);
  const q = item.question;
  const checked = state.checked[0] ?? false;
  const picked = state.selected[0];
  const right = checked && picked === q.answer;

  useEffect(() => {
    legendRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="topic-quiz__body">
      <p className="rv-card__meta">
        <span className="rv-card__tag">Câu hỏi cuối bài</span>
        {item.wrong && <span className="rv-card__tag">Từng trả lời sai</span>}
        {topic && (
          <Link to={topicHref(topic.subjectId, topic.topicId)} className="rv-card__topic">
            {topic.title}
          </Link>
        )}
      </p>
      <fieldset className="topic-quiz__question">
        <legend ref={legendRef} tabIndex={-1} className="topic-quiz__prompt">
          <span className="topic-quiz__step">{step}</span>
          <InlineText text={q.prompt} />
        </legend>
        <div className="topic-quiz__choices">
          {q.choices.map((c, k) => {
            const status = choiceStatus(q, state, 0, k);
            const note = status in CHOICE_NOTE ? CHOICE_NOTE[status as NoteKey] : '';
            return (
              <label key={k} className={`topic-quiz__choice is-${status}`}>
                <input
                  type="radio"
                  name={`${uid}-choice`}
                  value={k}
                  checked={picked === k}
                  disabled={checked}
                  onChange={() => setState(selectChoice(state, 0, k))}
                />
                <span className="topic-quiz__choice-text">
                  <InlineText text={c} />
                </span>
                {(status === 'correct' || status === 'answer') && <CheckIcon />}
                {status === 'wrong' && <CrossIcon />}
                {note && <span className="visually-hidden"> ({note})</span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="topic-quiz__feedback" role="status" aria-live="polite">
        {checked && (
          <div className={`topic-quiz__verdict ${right ? 'is-correct' : 'is-wrong'}`}>
            <p className="topic-quiz__verdict-title">
              {right ? <CheckIcon /> : <CrossIcon />}
              {right ? 'Chính xác!' : 'Chưa đúng.'}
            </p>
            <p className="topic-quiz__explain">
              <InlineText text={q.explain} />
            </p>
            {item.note && (
              <p className="topic-quiz__explain rv-card__note">
                <strong>Ghi chú của em: </strong>
                <InlineText text={item.note} />
              </p>
            )}
          </div>
        )}
      </div>

      {checked ? (
        <GradeBar
          item={item}
          now={now}
          answeredWrong={!right}
          onGrade={onGrade}
        />
      ) : (
        <div className="topic-quiz__actions">
          <button
            type="button"
            className="topic-quiz__btn"
            disabled={picked == null}
            onClick={() => setState(checkQuestion(state, 0))}
          >
            Kiểm tra
          </button>
          {picked == null && (
            <span className="topic-quiz__hint">Chọn một đáp án rồi bấm Kiểm tra.</span>
          )}
        </div>
      )}
    </div>
  );
}

function formatDate(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString('vi-VN');
  } catch {
    return '';
  }
}

/** Thẻ sổ lỗi: tự nhớ lại trước, bấm "Xem ghi chú" để đối chiếu. */
function MistakeFace({ item, step, topic, now, onGrade }: FaceProps<MistakeItem>) {
  const [shown, setShown] = useState(false);
  const headRef = useRef<HTMLHeadingElement>(null);
  const { entry } = item;
  const date = formatDate(entry.createdAt);

  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="topic-quiz__body">
      <p className="rv-card__meta">
        <span className="rv-card__tag">Sổ lỗi</span>
        <span className={`pp-kind pp-kind--${entry.kind}`}>
          {MISTAKE_KIND_LABELS[entry.kind]}
        </span>
        {topic && (
          <Link to={topicHref(topic.subjectId, topic.topicId)} className="rv-card__topic">
            {topic.title}
          </Link>
        )}
      </p>
      <div>
        <h2 ref={headRef} tabIndex={-1} className="topic-quiz__prompt rv-card__prompt">
          <span className="topic-quiz__step">{step}</span>
          Em từng ghi một lỗi loại “{MISTAKE_KIND_LABELS[entry.kind]}”
          {topic ? ` ở chủ đề ${topic.title}` : ''}. Thử nhớ lại: lỗi đó là gì, vì sao
          mắc và sửa thế nào?
        </h2>
        <p className="rv-card__source">
          {MISTAKE_SOURCE_LABELS[entry.source]}
          {date && ` · ghi ngày ${date}`}
        </p>
      </div>

      {shown ? (
        <>
          <div className="rv-card__answer">
            <p className="rv-card__answer-title">Ghi chú của em</p>
            <p className="pp-mistake__note">
              <InlineText text={entry.note} />
            </p>
          </div>
          <GradeBar item={item} now={now} onGrade={onGrade} />
        </>
      ) : (
        <div className="topic-quiz__actions">
          <button type="button" className="topic-quiz__btn" onClick={() => setShown(true)}>
            Xem ghi chú
          </button>
          <span className="topic-quiz__hint">Nhớ lại trong đầu trước rồi hãy xem.</span>
        </div>
      )}
    </div>
  );
}

interface ReviewCardViewProps {
  item: ReviewItem;
  /** Vị trí thẻ trong buổi, từ 1. */
  position: number;
  total: number;
  /** Chủ đề của thẻ nếu còn trên lộ trình. */
  topic: IndexedTopic | undefined;
  /** Thời điểm hiện tại, ms; dùng để ghi "ôn lại ngày mai" trên từng nút. */
  now: number;
  onGrade: (grade: ReviewGrade) => void;
}

/**
 * Một thẻ ôn: mặt trước (câu hỏi hoặc lời nhắc nhớ lại), mặt sau (giải thích
 * hoặc ghi chú) và ba nút tự đánh giá. Đặt `key` theo thẻ để mỗi thẻ bắt đầu
 * ở mặt trước.
 */
export default function ReviewCardView(props: ReviewCardViewProps) {
  const { item, position, total, topic, now, onGrade } = props;
  const step = `Thẻ ${position}/${total}`;
  return (
    <section className="topic-quiz rv-card" aria-label={step}>
      {item.kind === 'question' ? (
        <QuestionFace item={item} step={step} topic={topic} now={now} onGrade={onGrade} />
      ) : (
        <MistakeFace item={item} step={step} topic={topic} now={now} onGrade={onGrade} />
      )}
    </section>
  );
}
