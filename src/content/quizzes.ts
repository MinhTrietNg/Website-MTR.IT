import { useEffect, useState } from 'react';
import type { QuizQuestion, QuizzesFile } from './practice-types';
import { pickTopicQuestions } from '@/lib/quiz';

/**
 * Bộ nạp câu hỏi cuối bài: `src/content/<chuyên đề>/quizzes.json`, nạp lười
 * theo chuyên đề (mỗi tệp một chunk riêng), có cache theo chuyên đề.
 */
const quizModules = import.meta.glob<QuizzesFile>('./*/quizzes.json', {
  import: 'default',
});
const fileCache = new Map<string, Promise<unknown>>();

function loadFile(subjectId: string): Promise<unknown> {
  let p = fileCache.get(subjectId);
  if (!p) {
    const loader = quizModules[`./${subjectId}/quizzes.json`];
    // Thiếu tệp hoặc nạp lỗi: coi như không có câu hỏi; lỗi mạng thì cho thử lại.
    p = loader
      ? loader().catch(() => {
          fileCache.delete(subjectId);
          return null;
        })
      : Promise.resolve(null);
    fileCache.set(subjectId, p);
  }
  return p;
}

/** Chuyên đề có tệp câu hỏi hay không (không cần nạp). */
export function hasQuizFile(subjectId: string): boolean {
  return `./${subjectId}/quizzes.json` in quizModules;
}

/** Câu hỏi cuối bài của một chủ đề; rỗng nếu thiếu tệp hoặc thiếu chủ đề. */
export async function loadTopicQuiz(
  subjectId: string,
  topicId: string,
): Promise<QuizQuestion[]> {
  return pickTopicQuestions(await loadFile(subjectId), topicId);
}

/**
 * Câu hỏi của chủ đề: `undefined` khi đang nạp, mảng (có thể rỗng) khi xong.
 * Dùng chung cache với `loadTopicQuiz`, gọi ở nhiều nơi không nạp lại.
 */
export function useTopicQuiz(
  subjectId: string,
  topicId: string,
): QuizQuestion[] | undefined {
  const key = `${subjectId}/${topicId}`;
  const [state, setState] = useState<{ key: string; questions: QuizQuestion[] } | null>(
    null,
  );
  useEffect(() => {
    if (!hasQuizFile(subjectId)) return;
    let alive = true;
    void loadTopicQuiz(subjectId, topicId).then((questions) => {
      if (alive) setState({ key, questions });
    });
    return () => {
      alive = false;
    };
  }, [key, subjectId, topicId]);
  if (!hasQuizFile(subjectId)) return [];
  return state?.key === key ? state.questions : undefined;
}
