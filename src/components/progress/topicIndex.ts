import { getOrderedTopics } from '@/content';
import { orderedSubjects } from '@/lib/taxonomy';

/** Chủ đề trên lộ trình, kèm chuyên đề chứa nó. */
export interface IndexedTopic {
  subjectId: string;
  topicId: string;
  title: string;
}

/** Chuyên đề đang mở cùng các chủ đề theo thứ tự học. */
export interface IndexedSubject {
  id: string;
  title: string;
  topics: IndexedTopic[];
}

/** Chỉ mục chuyên đề và chủ đề cho trang tiến độ (dựng một lần). */
export interface TopicIndex {
  subjects: IndexedSubject[];
  byTopic: ReadonlyMap<string, IndexedTopic>;
}

let cached: TopicIndex | undefined;

/** Chỉ mục dựng từ lộ trình đã nạp sẵn; id chủ đề là duy nhất trên toàn site. */
export function getTopicIndex(): TopicIndex {
  if (cached) return cached;
  const byTopic = new Map<string, IndexedTopic>();
  const subjects: IndexedSubject[] = [];
  for (const o of orderedSubjects()) {
    if (!o.open) continue;
    const topics = getOrderedTopics(o.subject.id).map((t) => ({
      subjectId: o.subject.id,
      topicId: t.id,
      title: t.title,
    }));
    for (const t of topics) if (!byTopic.has(t.topicId)) byTopic.set(t.topicId, t);
    subjects.push({ id: o.subject.id, title: o.subject.title, topics });
  }
  cached = { subjects, byTopic };
  return cached;
}

/** Đường dẫn trang chủ đề. */
export function topicHref(subjectId: string, topicId: string): string {
  return `/hoc/${subjectId}/${topicId}`;
}
