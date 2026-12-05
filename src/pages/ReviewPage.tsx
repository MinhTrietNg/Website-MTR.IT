import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ReviewCardView from '@/components/review/ReviewCardView';
import { getTopicIndex, type TopicIndex } from '@/components/progress/topicIndex';
import Button from '@/components/ui/Button';
import { getLocalStore } from '@/lib/quiz';
import {
  CORRECT_FIRST_DELAY_DAYS,
  GRADE_LABELS,
  SESSION_LIMIT,
  daysUntil,
  describeDue,
  dueItems,
  nextDueAt,
  parseQuizMistakeId,
  saveGrade,
  sessionItems,
  type ReviewItem,
} from '@/lib/review';
import {
  REVIEW_GRADES,
  REVIEW_LADDER_DAYS,
  type LocalStore,
  type ReviewGrade,
} from '@/lib/store';
import { useReviewDeck } from '@/lib/useReviewDeck';
import './ProgressPage.css';
import './ReviewPage.css';

type Counts = Record<ReviewGrade, number>;

const NO_COUNTS: Counts = { forgot: 0, hazy: 0, good: 0 };

function formatDay(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: 'numeric',
      month: 'numeric',
    });
  } catch {
    return '';
  }
}

/** Chủ đề của một thẻ, nếu còn trên lộ trình. */
function topicOf(item: ReviewItem, index: TopicIndex) {
  const topicId =
    item.kind === 'question'
      ? item.topicId
      : (item.entry.topicId ?? parseQuizMistakeId(item.mistakeId)?.topicId);
  return topicId ? index.byTopic.get(topicId) : undefined;
}

interface SessionProps {
  items: ReviewItem[];
  store: LocalStore | null;
  index: TopicIndex;
  /** Buổi ôn kết thúc (hết thẻ hoặc bấm dừng); `unsaved` là số thẻ không lưu được lịch. */
  onEnd: (counts: Counts, unsaved: number) => void;
}

const UNSAVED_WARNING =
  'Không lưu được lịch ôn xuống máy này (bộ nhớ trình duyệt bị chặn hoặc đã đầy).';

/** Một buổi ôn: đi lần lượt qua các thẻ đã chốt lúc bắt đầu. */
function ReviewSession({ items, store, index, onEnd }: SessionProps) {
  const [pos, setPos] = useState(0);
  const [counts, setCounts] = useState<Counts>(NO_COUNTS);
  const [unsaved, setUnsaved] = useState(0);
  const item = items[pos];

  const onGrade = useCallback(
    (grade: ReviewGrade) => {
      if (!item) return;
      const { saved } = saveGrade(store, item, grade, Date.now());
      const lost = unsaved + (saved ? 0 : 1);
      const next = { ...counts, [grade]: counts[grade] + 1 };
      setUnsaved(lost);
      setCounts(next);
      if (pos + 1 >= items.length) onEnd(next, lost);
      else setPos(pos + 1);
    },
    [item, store, counts, unsaved, pos, items.length, onEnd],
  );

  if (!item) return null;
  return (
    <div className="rv-session">
      {unsaved > 0 && (
        <p className="pp-warn" role="alert">
          {UNSAVED_WARNING} Vẫn ôn tiếp được, nhưng {unsaved} thẻ vừa chấm sẽ đến hạn
          lại sau khi đóng trang.
        </p>
      )}
      <ReviewCardView
        key={item.cardId}
        item={item}
        position={pos + 1}
        total={items.length}
        topic={topicOf(item, index)}
        now={Date.now()}
        onGrade={onGrade}
      />
      <div className="pp-actions">
        <button type="button" className="pp-btn pp-btn--link" onClick={() => onEnd(counts, unsaved)}>
          Dừng buổi ôn
        </button>
      </div>
    </div>
  );
}

/** Giải thích lịch ôn bằng lời cho người học. */
function HowItWorks() {
  return (
    <details className="rv-how">
      <summary className="rv-how__summary">Lịch ôn hoạt động thế nào?</summary>
      <ul className="rv-how__list">
        <li>
          Thẻ lấy từ <strong>sổ lỗi</strong> và <strong>câu hỏi cuối bài</strong> đã
          làm. Câu từng sai và mục sổ lỗi đến hạn ngay; câu làm đúng thì{' '}
          {CORRECT_FIRST_DELAY_DAYS} ngày sau mới hỏi lại.
        </li>
        <li>
          <strong>{GRADE_LABELS.good}</strong>: khoảng ôn giãn dần{' '}
          {REVIEW_LADDER_DAYS.join(' → ')} ngày.
        </li>
        <li>
          <strong>{GRADE_LABELS.hazy}</strong>: giữ nguyên khoảng đang có.
        </li>
        <li>
          Lần ôn đầu của một mục sổ lỗi hay một câu từng sai, mức nào cũng hẹn ngày
          mai; lựa chọn ở lần đó quyết định các lần sau: {GRADE_LABELS.good} thì lần kế
          giãn ra 3 ngày, hai mức kia thì vẫn 1 ngày.
        </li>
        <li>
          Câu làm đúng đứng sẵn ở bậc {CORRECT_FIRST_DELAY_DAYS} ngày, nên{' '}
          {GRADE_LABELS.good} ở lần ôn đầu sẽ giãn tiếp lên 7 ngày. Vừa trả lời sai một
          câu thì chỉ chọn được {GRADE_LABELS.forgot} hoặc {GRADE_LABELS.hazy}.
        </li>
        <li>
          <strong>{GRADE_LABELS.forgot}</strong>: ngày mai ôn lại và leo lại từ đầu.
        </li>
        <li>
          Mỗi buổi tối đa {SESSION_LIMIT} thẻ. Xóa một mục khỏi sổ lỗi thì thẻ của mục
          đó cũng biến mất.
        </li>
      </ul>
    </details>
  );
}

/**
 * Trang "Ôn tập": ôn cách quãng các mục sổ lỗi và câu hỏi cuối bài đã làm.
 * Lịch ôn lưu trên máy người học, cùng kho với trang tiến độ.
 */
export default function ReviewPage() {
  const store = useMemo(() => getLocalStore(), []);
  const index = useMemo(() => getTopicIndex(), []);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const state = useReviewDeck(store, version);
  const deck = state.status === 'ready' ? state.deck : undefined;
  const [session, setSession] = useState<{ id: number; items: ReviewItem[] } | null>(
    null,
  );
  const [result, setResult] = useState<Counts | null>(null);
  const [unsaved, setUnsaved] = useState(0);
  const statusRef = useRef<HTMLHeadingElement>(null);
  const ended = useRef(false);

  useEffect(() => {
    // Trả lại tiêu đề cũ khi rời trang, vì các trang khác không tự đặt tiêu đề.
    const prev = document.title;
    document.title = 'Ôn tập · MTR.IT';
    return () => {
      document.title = prev;
    };
  }, []);

  // Tab khác ghi vào kho (làm câu hỏi, sửa sổ lỗi): đọc lại.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith('mtr.store.')) refresh();
    };
    // Quay lại tab (có thể đã sang ngày mới): tính lại "hôm nay".
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  // Buổi ôn vừa đóng: thẻ biến mất nên đưa tiêu điểm tới phần kết quả.
  useEffect(() => {
    if (session || !ended.current) return;
    ended.current = false;
    statusRef.current?.focus();
  }, [session]);

  const now = Date.now();
  const due = deck ? dueItems(deck, now) : [];

  const start = () => {
    if (!deck) return;
    const items = sessionItems(deck, Date.now());
    if (items.length === 0) return;
    setResult(null);
    setUnsaved(0);
    setSession((s) => ({ id: (s?.id ?? 0) + 1, items }));
  };

  const end = (counts: Counts, lost: number) => {
    setUnsaved(lost);
    ended.current = true;
    const graded = REVIEW_GRADES.reduce((n, g) => n + counts[g], 0);
    setResult(graded > 0 ? counts : null);
    setSession(null);
    refresh();
  };

  const next = deck ? nextDueAt(deck, now) : null;
  const nextCount =
    deck && next !== null
      ? deck.filter((it) => daysUntil(it.card.dueAt, now) === daysUntil(next, now)).length
      : 0;
  const planned = Math.min(due.length, SESSION_LIMIT);

  let body;
  if (session) {
    body = (
      <ReviewSession
        key={session.id}
        items={session.items}
        store={store}
        index={index}
        onEnd={end}
      />
    );
  } else if (state.status === 'error') {
    body = (
      <section className="rv-panel pp-card" aria-labelledby="rv-error">
        <h2 id="rv-error" className="pp-h2">
          Chưa tải được câu hỏi
        </h2>
        <p className="pp-lead">
          Thẻ ôn cần nội dung câu hỏi cuối bài nhưng tải không thành công (có thể do
          mất mạng). Lịch ôn vẫn nguyên.
        </p>
        <div className="rv-links">
          <button type="button" className="pp-btn pp-btn--primary" onClick={state.retry}>
            Thử lại
          </button>
        </div>
      </section>
    );
  } else if (deck === undefined) {
    body = (
      <p className="pp-empty" role="status">
        Đang chuẩn bị thẻ ôn…
      </p>
    );
  } else if (deck.length === 0) {
    body = (
      <section className="rv-panel pp-card" aria-labelledby="rv-empty">
        <h2 id="rv-empty" className="pp-h2">
          Chưa có thẻ nào để ôn
        </h2>
        <p className="pp-lead">
          Thẻ ôn tự sinh từ hai nơi: câu hỏi “Tự kiểm tra nhanh” ở cuối mỗi trang chủ đề
          (làm xong là có thẻ, câu sai được ôn trước) và các mục đã ghi trong sổ lỗi.
        </p>
        <div className="rv-links">
          <Button to="/">Chọn một chủ đề để học</Button>
          <Button to="/tien-do" variant="secondary">
            Mở sổ lỗi
          </Button>
        </div>
      </section>
    );
  } else {
    const total = result ? REVIEW_GRADES.reduce((n, g) => n + result[g], 0) : 0;
    body = (
      <section className="rv-panel pp-card" aria-labelledby="rv-status">
        <h2 id="rv-status" ref={statusRef} tabIndex={-1} className="pp-h2 rv-status">
          {result
            ? `Xong buổi ôn: ${total} thẻ`
            : due.length > 0
              ? `Hôm nay có ${due.length} thẻ đến hạn`
              : 'Hôm nay không còn thẻ nào đến hạn'}
        </h2>
        {result && unsaved > 0 && (
          <p className="pp-warn" role="alert">
            {UNSAVED_WARNING} {unsaved} thẻ vừa chấm sẽ đến hạn lại sau khi đóng
            trang.
          </p>
        )}
        {result && (
          <dl className="pp-stats rv-stats">
            {[...REVIEW_GRADES].reverse().map((g) => (
              <div key={g} className="pp-stat">
                <dt>{GRADE_LABELS[g]}</dt>
                <dd>{result[g]}</dd>
              </div>
            ))}
          </dl>
        )}
        {result && due.length > 0 && (
          <p className="pp-total">
            Hôm nay còn <strong>{due.length}</strong> thẻ đến hạn.
          </p>
        )}
        {due.length > 0 ? (
          <>
            {!result && due.length > planned && (
              <p className="pp-lead">
                Mỗi buổi tối đa {SESSION_LIMIT} thẻ; phần còn lại để buổi sau.
              </p>
            )}
            <div className="rv-links">
              <button type="button" className="pp-btn pp-btn--primary" onClick={start}>
                {result ? `Ôn tiếp ${planned} thẻ` : `Bắt đầu ôn ${planned} thẻ`}
              </button>
            </div>
          </>
        ) : (
          <p className="pp-total" data-testid="rv-next">
            {next !== null ? (
              <>
                Lần ôn kế: <strong>{describeDue(next, now)}</strong> ({formatDay(next)}),{' '}
                {nextCount} thẻ.
              </>
            ) : (
              'Chưa có lịch cho lần ôn kế.'
            )}
          </p>
        )}
        <p className="pp-lead">
          Bộ thẻ hiện có {deck.length} thẻ. Muốn thêm thẻ: làm câu hỏi cuối bài hoặc ghi
          thêm vào <Link to="/tien-do">sổ lỗi</Link>.
        </p>
      </section>
    );
  }

  return (
    <div className="container pp rv">
      <header className="pp-head">
        <p className="pp-eyebrow">Ôn tập</p>
        <h1 className="pp-title">Ôn tập</h1>
        <p className="pp-lead">
          Ôn lại đúng lúc sắp quên: lỗi đã ghi và câu hỏi cuối bài đã làm quay lại theo
          khoảng cách tăng dần. Lịch ôn được lưu trên máy này.
        </p>
        {store?.mode === 'memory' && (
          <p className="pp-warn" role="note">
            Trình duyệt đang chặn lưu trữ, nên lịch ôn chỉ giữ đến khi đóng trang.
          </p>
        )}
      </header>
      {body}
      {!session && <HowItWorks />}
    </div>
  );
}
