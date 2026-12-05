import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNextStudy } from '@/components/layout/nextStudy';
import BackupPanel from '@/components/progress/BackupPanel';
import CodeforcesSync from '@/components/progress/CodeforcesSync';
import MistakeLog from '@/components/progress/MistakeLog';
import { getTopicIndex, topicHref } from '@/components/progress/topicIndex';
import { useAllProgress } from '@/lib/progress';
import {
  summarizeProgress,
  summarizeQuiz,
  toMistakeItems,
  WEAK_RATIO,
} from '@/lib/progressSummary';
import { getLocalStore } from '@/lib/quiz';
import { dueItems } from '@/lib/review';
import type { LiveRecord, LocalStore, MistakeEntry, QuizResult } from '@/lib/store';
import { useReviewDeck } from '@/lib/useReviewDeck';
import { Reveal } from '@/components/ui/Reveal';
import './ProgressPage.css';

/** Đọc một bộ sưu tập; lỗi đọc trả mảng rỗng thay vì làm vỡ trang. */
function safeList<T>(read: () => T[]): T[] {
  try {
    return read();
  } catch {
    return [];
  }
}

function readQuiz(store: LocalStore | null): QuizResult[] {
  if (!store) return [];
  return safeList(() => store.list('quizResults').map((r) => r.data));
}

function readMistakes(store: LocalStore | null): Array<LiveRecord<MistakeEntry>> {
  if (!store) return [];
  return safeList(() => store.list('mistakes'));
}

/** Thanh tiến độ: phần trăm đã có ở dạng chữ bên cạnh, thanh chỉ để nhìn. */
function Bar({ percent }: { percent: number }) {
  return (
    <span className="pp-bar" aria-hidden="true">
      <span className="pp-bar__fill bar" style={{ width: `${percent}%` }} />
    </span>
  );
}

/**
 * Trang "Tiến độ học tập": tiến độ theo chuyên đề, kết quả câu hỏi cuối bài,
 * bài luyện đã qua (nối handle Codeforces), sổ lỗi cá nhân và sao lưu. Mọi dữ
 * liệu nằm trên máy người học.
 */
export default function ProgressPage() {
  const store = useMemo(() => getLocalStore(), []);
  const index = useMemo(() => getTopicIndex(), []);
  const doneOf = useAllProgress();
  const next = useNextStudy();
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const review = useReviewDeck(store, version);
  const dueCount =
    review.status === 'ready' ? dueItems(review.deck, Date.now()).length : null;

  useEffect(() => {
    // Trả lại tiêu đề cũ khi rời trang, vì các trang khác không tự đặt tiêu đề.
    const prev = document.title;
    document.title = 'Tiến độ học tập · MTR.IT';
    return () => {
      document.title = prev;
    };
  }, []);

  // Tab khác ghi vào kho (làm câu hỏi, khôi phục): đọc lại.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith('mtr.store.')) refresh();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refresh]);

  const progress = useMemo(
    () =>
      summarizeProgress(
        index.subjects.map((s) => ({
          id: s.id,
          title: s.title,
          topicIds: s.topics.map((t) => t.topicId),
        })),
        doneOf,
      ),
    [index, doneOf],
  );

  const quiz = useMemo(
    () =>
      summarizeQuiz(readQuiz(store), (subjectId, topicId) => {
        const t = index.byTopic.get(topicId);
        return t && t.subjectId === subjectId ? t.title : undefined;
      }),
    // `version` buộc đọc lại kho sau mỗi thay đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, index, version],
  );

  const mistakes = useMemo(
    () =>
      toMistakeItems(
        readMistakes(store),
        (topicId) => index.byTopic.get(topicId)?.subjectId,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, index, version],
  );

  const subjectTitle = (id: string) =>
    index.subjects.find((s) => s.id === id)?.title ?? id;

  return (
    <div className="container pp">
      <header className="pp-head">
        <p className="pp-eyebrow">Tiến độ</p>
        <h1 className="pp-title">Tiến độ học tập</h1>
        <p className="pp-lead">
          Chủ đề đã học, kết quả câu hỏi cuối bài và sổ lỗi. Chưa cần tài khoản: mọi
          thứ được lưu trên máy này.
        </p>
        {store?.mode === 'memory' && (
          <p className="pp-warn" role="note">
            Trình duyệt đang chặn lưu trữ, nên dữ liệu chỉ giữ đến khi đóng trang.
          </p>
        )}
      </header>

      <dl className="pp-kpis" aria-label="Số liệu tổng">
        <div className="pp-kpi pp-kpi--lead">
          <dt>Chủ đề đã học</dt>
          <dd>
            {progress.done}
            <span className="pp-kpi__of">/{progress.total}</span>
          </dd>
        </div>
        <div className="pp-kpi">
          <dt>Hoàn thành</dt>
          <dd>{progress.percent}%</dd>
        </div>
        <div className="pp-kpi">
          <dt>Câu hỏi cuối bài đã làm</dt>
          <dd>{quiz.attempted}</dd>
        </div>
      </dl>

      <p className="pp-review">
        <Link to="/on-tap" className="pp-btn pp-btn--primary">
          Ôn tập
        </Link>
        {dueCount !== null && (
          <span className="pp-review__count">
            {dueCount > 0
              ? `${dueCount} thẻ đến hạn hôm nay`
              : 'Hôm nay không có thẻ đến hạn'}
          </span>
        )}
      </p>

      {progress.done === 0 && (
        <div className="pp-start">
          <p className="pp-start__text">Chưa học chủ đề nào.</p>
          {next ? (
            <Link to={next.href} className="pp-btn pp-btn--primary">
              {next.kind === 'resume' ? 'Học tiếp' : 'Bắt đầu'}: {next.title}
            </Link>
          ) : (
            <Link to="/" className="pp-btn pp-btn--primary">
              Về trang chủ
            </Link>
          )}
        </div>
      )}

      <Reveal as="section" delay={0} className="pp-section" aria-labelledby="pp-overview">
        <h2 id="pp-overview" className="pp-h2">
          Theo chuyên đề
        </h2>
        <p className="pp-total">
          Đã học <strong>{progress.done}</strong>/{progress.total} chủ đề (
          {progress.percent}%).
        </p>
        <ul className="pp-subjects">
          {progress.rows.map((r, i) => (
            <li key={r.subjectId} className="pp-subject">
              <span className="pp-subject__num" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <Link to={`/hoc/${r.subjectId}`} className="pp-subject__link">
                {r.title}
              </Link>
              <span className="pp-subject__pct">{r.percent}%</span>
              <span className="pp-subject__count">
                {r.done}/{r.total} chủ đề
              </span>
              <Bar percent={r.percent} />
            </li>
          ))}
        </ul>
      </Reveal>

      <Reveal as="section" delay={1} className="pp-section pp-card" aria-labelledby="pp-quiz">
        <h2 id="pp-quiz" className="pp-h2">
          Câu hỏi cuối bài
        </h2>
        {quiz.attempted === 0 ? (
          <p className="pp-empty">
            Chưa làm phần câu hỏi cuối bài nào; phần này nằm ở cuối mỗi trang chủ đề.
          </p>
        ) : (
          <>
            <dl className="pp-stats">
              <div className="pp-stat">
                <dt>Chủ đề đã làm</dt>
                <dd>{quiz.attempted}</dd>
              </div>
              <div className="pp-stat">
                <dt>Tỉ lệ đúng trung bình</dt>
                <dd>{quiz.averagePercent}%</dd>
              </div>
            </dl>
            <h3 className="pp-h3">Nên ôn lại</h3>
            {quiz.weak.length === 0 ? (
              <p className="pp-empty">
                Không có chủ đề nào dưới {Math.round(WEAK_RATIO * 100)}% ở lần làm gần
                nhất.
              </p>
            ) : (
              <ul className="pp-weak">
                {quiz.weak.map((w) => (
                  <li key={`${w.subjectId}/${w.topicId}`} className="pp-weak__item">
                    <Link
                      to={{
                        pathname: topicHref(w.subjectId, w.topicId),
                        hash: '#cau-hoi',
                      }}
                      className="pp-weak__link"
                    >
                      {w.title}
                      <span className="visually-hidden">
                        : làm lại câu hỏi cuối bài
                      </span>
                    </Link>
                    <span className="pp-weak__meta">
                      {subjectTitle(w.subjectId)} · đúng {w.correct}/{w.total} (
                      {w.percent}%)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Reveal>

      <Reveal as="section" delay={2} className="pp-section pp-card" aria-labelledby="pp-cf">
        <h2 id="pp-cf" className="pp-h2">
          Bài luyện trên Codeforces
        </h2>
        <CodeforcesSync store={store} index={index} version={version} onChange={refresh} />
      </Reveal>

      <Reveal as="section" delay={0} className="pp-section pp-card" aria-labelledby="pp-log">
        <h2 id="pp-log" className="pp-h2">
          Sổ lỗi
        </h2>
        <MistakeLog store={store} items={mistakes} index={index} onChange={refresh} />
      </Reveal>

      <Reveal as="section" delay={1} className="pp-section pp-card" aria-labelledby="pp-backup">
        <h2 id="pp-backup" className="pp-h2">
          Sao lưu
        </h2>
        <BackupPanel store={store} doneOf={doneOf} onChange={refresh} />
      </Reveal>
    </div>
  );
}
