import { getOrderedTopics, getTopicMeta } from '@/content';
import { lastVisitHref, useAllProgress, useLastVisited } from '@/lib/progress';
import { orderedSubjects } from '@/lib/taxonomy';

export interface ResumeTarget {
  href: string;
  title: string;
  /** `resume`: mở lại bài học gần nhất; `start`: bài đầu tiên chưa học. */
  kind: 'resume' | 'start';
}

/**
 * Đích của nút "Học tiếp": có lần học gần nhất thì mở lại đúng bài và tab đó;
 * chưa có thì là bài đầu tiên chưa học theo thứ tự chuyên đề rồi thứ tự chủ đề.
 */
export function useResumeTarget(): ResumeTarget | null {
  const last = useLastVisited();
  const getDone = useAllProgress();
  if (last) {
    const meta = getTopicMeta(last.subjectId, last.topicId);
    if (meta) return { href: lastVisitHref(last), title: meta.title, kind: 'resume' };
  }
  for (const o of orderedSubjects()) {
    if (!o.open) continue;
    const done = getDone(o.subject.id);
    const t = getOrderedTopics(o.subject.id).find((x) => !done.has(x.id));
    if (t) return { href: `/hoc/${o.subject.id}/${t.id}`, title: t.title, kind: 'start' };
  }
  return null;
}
