import { useCallback, useEffect, useMemo, useState } from 'react';
import type { QuizQuestion, QuizzesFile } from '@/content/practice-types';
import { pickTopicQuestions } from '@/lib/quiz';
import {
  buildDeck,
  quizTopicsToLoad,
  topicKey,
  type ReviewItem,
  type ReviewSources,
} from '@/lib/review';
import type { LocalStore } from '@/lib/store';

type StoredSources = Omit<ReviewSources, 'questionsOf'>;

const EMPTY: StoredSources = { mistakes: [], quizResults: [], cards: {} };

/**
 * Tệp câu hỏi theo chuyên đề, nạp lười. Cùng module với bộ nạp của trang chủ
 * đề nên trình duyệt chỉ tải mỗi tệp một lần; khác ở chỗ lỗi tải được giữ
 * nguyên là lỗi, không bị đổi thành "không có câu hỏi".
 */
const quizFiles = import.meta.glob<QuizzesFile>('../content/*/quizzes.json', {
  import: 'default',
});

/** Tệp câu hỏi của một chuyên đề; chuyên đề không có tệp cho `null`. Ném khi tải lỗi. */
function loadQuizFile(subjectId: string): Promise<unknown> {
  const loader = quizFiles[`../content/${subjectId}/quizzes.json`];
  return loader ? loader() : Promise.resolve(null);
}

/** Đọc ba bộ sưu tập; lỗi đọc coi như chưa có dữ liệu, không làm vỡ trang. */
function readSources(store: LocalStore | null): StoredSources {
  if (!store) return EMPTY;
  try {
    return {
      mistakes: store.list('mistakes'),
      quizResults: store.list('quizResults').map((r) => r.data),
      cards: store.snapshot('reviewCards'),
    };
  } catch {
    return EMPTY;
  }
}

/** Trạng thái bộ thẻ ôn. */
export type ReviewDeckState =
  | { status: 'loading' }
  | { status: 'ready'; deck: ReviewItem[] }
  /** Không tải được tệp câu hỏi: không dựng thẻ, để thẻ câu hỏi không đổi loại. */
  | { status: 'error'; retry: () => void };

type Loaded =
  | { key: string; ok: true; questions: Map<string, QuizQuestion[]> }
  | { key: string; ok: false };

/**
 * Bộ thẻ ôn dựng từ kho cục bộ và các tệp câu hỏi (nạp lười theo chuyên đề).
 *
 * Parameters
 * ----------
 * store : LocalStore or None
 *     Kho cục bộ; `null` cho bộ thẻ rỗng.
 * version : int
 *     Đổi giá trị để đọc lại kho sau một lần ghi.
 *
 * Returns
 * -------
 * ReviewDeckState
 *     `loading` khi đang nạp câu hỏi; `error` (kèm hàm thử lại) khi có tệp
 *     câu hỏi tải lỗi; `ready` kèm bộ thẻ khi xong.
 */
export function useReviewDeck(store: LocalStore | null, version: number): ReviewDeckState {
  // `version` buộc đọc lại kho sau mỗi thay đổi.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sources = useMemo(() => readSources(store), [store, version]);
  const topics = useMemo(
    () => quizTopicsToLoad(sources.quizResults, sources.mistakes),
    [sources],
  );
  const wanted = topics.map((t) => topicKey(t.subjectId, t.topicId)).join('|');
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setLoaded(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    const subjects = [...new Set(topics.map((t) => t.subjectId))];
    Promise.all(subjects.map(async (s) => [s, await loadQuizFile(s)] as const))
      .then((files) => {
        if (!alive) return;
        const bySubject = new Map(files);
        const questions = new Map(
          topics.map((t) => [
            topicKey(t.subjectId, t.topicId),
            pickTopicQuestions(bySubject.get(t.subjectId), t.topicId),
          ]),
        );
        setLoaded({ key: wanted, ok: true, questions });
      })
      .catch(() => {
        if (alive) setLoaded({ key: wanted, ok: false });
      });
    return () => {
      alive = false;
    };
    // `wanted` đại diện cho `topics`: chỉ nạp lại khi danh sách chủ đề đổi
    // hoặc người học bấm thử lại.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, attempt]);

  return useMemo<ReviewDeckState>(() => {
    if (!loaded || loaded.key !== wanted) return { status: 'loading' };
    if (!loaded.ok) return { status: 'error', retry };
    const deck = buildDeck({
      ...sources,
      questionsOf: (s, t) => loaded.questions.get(topicKey(s, t)) ?? [],
    });
    return { status: 'ready', deck };
  }, [loaded, wanted, sources, retry]);
}
