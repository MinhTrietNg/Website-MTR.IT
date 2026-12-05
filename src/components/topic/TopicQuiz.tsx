import { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTopicQuiz } from '@/content/quizzes';
import type { QuizQuestion } from '@/content/practice-types';
import {
  checkQuestion,
  choiceStatus,
  getLocalStore,
  initialQuizState,
  isFinished,
  nextQuestion,
  quizScore,
  readQuizResult,
  recordQuizMistake,
  saveQuizResult,
  selectChoice,
} from '@/lib/quiz';
import type { QuizResult } from '@/lib/store';
import InlineText from './InlineText';
import './TopicQuiz.css';

/** Mã neo của phần câu hỏi, dùng cho mục lục "Trong bài này". */
const SECTION_ID = 'cau-hoi';

/** Kho cục bộ dùng chung; không tạo được (trình duyệt chặn lưu trữ) thì `null`. */
const getStore = getLocalStore;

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

function formatDate(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString('vi-VN');
  } catch {
    return '';
  }
}

function LastResult({ result }: { result: QuizResult }) {
  const date = formatDate(result.lastAttemptAt);
  return (
    <p className="topic-quiz__last">
      Lần trước: đúng {result.correct}/{result.total} câu
      {date && ` · ${date}`}
      {result.attempts > 1 && ` · đã làm ${result.attempts} lần`}
    </p>
  );
}

interface RunnerProps {
  subjectId: string;
  topicId: string;
  questions: QuizQuestion[];
}

function QuizRunner({ subjectId, topicId, questions }: RunnerProps) {
  const uid = useId();
  const [state, setState] = useState(() => initialQuizState(questions.length));
  const [last, setLast] = useState(() => readQuizResult(getStore(), subjectId, topicId));
  const [summary, setSummary] = useState(false);
  // Câu sai vừa ghi được vào sổ lỗi (nguồn của trang Ôn tập); `null` nếu không có.
  const [queued, setQueued] = useState<number | null>(null);
  const legendRef = useRef<HTMLLegendElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const moved = useRef(false);

  // Chuyển câu hoặc mở bảng kết quả: đưa tiêu điểm tới nội dung mới (không ở lần dựng đầu).
  useEffect(() => {
    if (!moved.current) return;
    (summary ? summaryRef.current : legendRef.current)?.focus();
  }, [state.current, summary]);

  const i = state.current;
  const q = questions[i];
  if (!q) return null;
  const checked = state.checked[i] ?? false;
  const picked = state.selected[i];
  const isLast = i === questions.length - 1;
  const right = checked && picked === q.answer;

  const onCheck = () => {
    const next = checkQuestion(state, i);
    setState(next);
    if (next !== state && next.selected[i] !== q.answer) {
      // Trả lời sai: ghi vào sổ lỗi; lỗi lưu trữ bị nuốt trong hàm, không vỡ giao diện.
      // Sổ lỗi là nguồn của bộ thẻ Ôn tập, nên chỉ báo "sẽ quay lại" khi ghi được.
      const info = { subjectId, topicId, question: q };
      const id = recordQuizMistake(getStore(), info, Date.now());
      setQueued(id ? i : null);
    }
    if (isFinished(next) && !isFinished(state)) {
      const { correct, total } = quizScore(questions, next);
      // Ghi lỗi vẫn trả kết quả; kho không tạo được thì bỏ qua lặng lẽ.
      saveQuizResult(getStore(), { subjectId, topicId, correct, total }, Date.now());
    }
  };

  const onNext = () => {
    moved.current = true;
    if (isLast) setSummary(true);
    else setState(nextQuestion(state));
  };

  const onRestart = () => {
    moved.current = true;
    setLast(readQuizResult(getStore(), subjectId, topicId));
    setState(initialQuizState(questions.length));
    setSummary(false);
    setQueued(null);
  };

  if (summary) {
    const { correct, total } = quizScore(questions, state);
    return (
      <div className="topic-quiz__summary">
        <p ref={summaryRef} tabIndex={-1} className="topic-quiz__score">
          Em đúng {correct}/{total} câu
        </p>
        <ol className="topic-quiz__recap">
          {questions.map((qq, k) => {
            const ok = state.selected[k] === qq.answer;
            return (
              <li key={k} className={ok ? 'is-correct' : 'is-wrong'}>
                {ok ? <CheckIcon /> : <CrossIcon />}
                <span>
                  Câu {k + 1}: {ok ? 'đúng' : 'sai'}
                </span>
              </li>
            );
          })}
        </ol>
        {last && <LastResult result={last} />}
        <button type="button" className="topic-quiz__btn" onClick={onRestart}>
          Làm lại
        </button>
      </div>
    );
  }

  const name = `${uid}-q${i}`;
  return (
    <div className="topic-quiz__body">
      {last && i === 0 && !checked && <LastResult result={last} />}
      <fieldset className="topic-quiz__question">
        <legend ref={legendRef} tabIndex={-1} className="topic-quiz__prompt">
          <span className="topic-quiz__step">
            Câu {i + 1}/{questions.length}
          </span>
          <InlineText text={q.prompt} />
        </legend>
        <div className="topic-quiz__choices">
          {q.choices.map((c, k) => {
            const status = choiceStatus(q, state, i, k);
            const note = status in CHOICE_NOTE ? CHOICE_NOTE[status as NoteKey] : '';
            return (
              <label key={k} className={`topic-quiz__choice is-${status}`}>
                <input
                  type="radio"
                  name={name}
                  value={k}
                  checked={picked === k}
                  disabled={checked}
                  onChange={() => setState(selectChoice(state, i, k))}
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
            {!right && queued === i && (
              <p className="topic-quiz__explain">Câu này sẽ quay lại trong Ôn tập.</p>
            )}
          </div>
        )}
      </div>

      <div className="topic-quiz__actions">
        {checked ? (
          <button type="button" className="topic-quiz__btn" onClick={onNext}>
            {isLast ? 'Xem kết quả' : 'Câu tiếp'}
          </button>
        ) : (
          <button
            type="button"
            className="topic-quiz__btn"
            disabled={picked == null}
            onClick={onCheck}
          >
            Kiểm tra
          </button>
        )}
        {!checked && picked == null && (
          <span className="topic-quiz__hint">Chọn một đáp án rồi bấm Kiểm tra.</span>
        )}
      </div>
    </div>
  );
}

interface TopicQuizProps {
  subjectId: string;
  topicId: string;
}

/**
 * Câu hỏi cuối bài của một chủ đề: hiện từng câu, chấm khi bấm "Kiểm tra",
 * lưu số câu đúng lần gần nhất. Không có câu hỏi thì không hiện gì.
 */
export default function TopicQuiz({ subjectId, topicId }: TopicQuizProps) {
  const questions = useTopicQuiz(subjectId, topicId);
  const { hash } = useLocation();
  const ready = !!questions && questions.length > 0;

  // Liên kết tới `#cau-hoi` (từ trang tiến độ): khối nạp muộn nên tự cuộn khi đã hiện.
  useEffect(() => {
    if (!ready || hash !== `#${SECTION_ID}`) return;
    const el = document.getElementById(SECTION_ID);
    if (!el) return;
    el.scrollIntoView({ block: 'start' });
    el.focus({ preventScroll: true });
  }, [ready, hash]);

  if (!questions || questions.length === 0) return null;
  return (
    <section
      id={SECTION_ID}
      tabIndex={-1}
      className="topic-section topic-quiz"
      aria-labelledby={`${SECTION_ID}-h`}
    >
      <h2 id={`${SECTION_ID}-h`} className="topic-section__title">
        Câu hỏi cuối bài
      </h2>
      <p className="topic-quiz__intro">
        {questions.length} câu trắc nghiệm ngắn để xem em đã nắm ý chính của bài chưa.
      </p>
      <QuizRunner
        key={`${subjectId}/${topicId}`}
        subjectId={subjectId}
        topicId={topicId}
        questions={questions}
      />
    </section>
  );
}
