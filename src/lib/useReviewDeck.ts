import { useEffect, useMemo, useState } from 'react';
import type { QuizQuestion } from '@/content/practice-types';
import { loadTopicQuiz } from '@/content/quizzes';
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
 * list of ReviewItem or undefined
 *     `undefined` khi đang nạp câu hỏi.
 */
export function useReviewDeck(
  store: LocalStore | null,
  version: number,
): ReviewItem[] | undefined {
  // `version` buộc đọc lại kho sau mỗi thay đổi.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sources = useMemo(() => readSources(store), [store, version]);
  const topics = useMemo(
    () => quizTopicsToLoad(sources.quizResults, sources.mistakes),
    [sources],
  );
  const wanted = topics.map((t) => topicKey(t.subjectId, t.topicId)).join('|');
  const [loaded, setLoaded] = useState<{
    key: string;
    questions: Map<string, QuizQuestion[]>;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all(
      topics.map(async (t) => {
        const list = await loadTopicQuiz(t.subjectId, t.topicId).catch(() => []);
        return [topicKey(t.subjectId, t.topicId), list] as const;
      }),
    ).then((entries) => {
      if (alive) setLoaded({ key: wanted, questions: new Map(entries) });
    });
    return () => {
      alive = false;
    };
    // `wanted` đại diện cho `topics`: chỉ nạp lại khi danh sách chủ đề đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);

  return useMemo(() => {
    if (!loaded || loaded.key !== wanted) return undefined;
    return buildDeck({
      ...sources,
      questionsOf: (s, t) => loaded.questions.get(topicKey(s, t)) ?? [],
    });
  }, [loaded, wanted, sources]);
}
