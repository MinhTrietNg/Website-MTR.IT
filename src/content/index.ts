import type { Problem, Roadmap, TopicContent, TopicMeta } from './types';

/**
 * Bộ nạp nội dung theo chuyên đề.
 *
 * Quy ước thư mục: `src/content/<subjectId>/roadmap.json`,
 * `src/content/<subjectId>/problems.json` và mỗi chủ đề một file
 * `src/content/<subjectId>/topics/<topicId>.ts` (export default TopicContent).
 * Roadmap và bài tập nạp sẵn (nhỏ); nội dung chủ đề nạp lười theo trang.
 */
const roadmapModules = import.meta.glob<Roadmap>('./*/roadmap.json', {
  eager: true,
  import: 'default',
});
const problemModules = import.meta.glob<{ problems: Problem[] }>(
  './*/problems.json',
  { eager: true, import: 'default' },
);
const topicModules = import.meta.glob<TopicContent>('./*/topics/*.ts', {
  import: 'default',
});

const EMPTY_ROADMAP: Roadmap = { stages: [], topics: [] };

export function getRoadmap(subjectId: string): Roadmap {
  return roadmapModules[`./${subjectId}/roadmap.json`] ?? EMPTY_ROADMAP;
}

export function getTopicMeta(
  subjectId: string,
  topicId: string,
): TopicMeta | undefined {
  return getRoadmap(subjectId).topics.find((t) => t.id === topicId);
}

export function getProblems(subjectId: string, topicId?: string): Problem[] {
  const all = problemModules[`./${subjectId}/problems.json`]?.problems ?? [];
  return topicId ? all.filter((p) => p.topic === topicId) : all;
}

/** Trả về `null` nếu chủ đề chưa có nội dung chi tiết. */
export async function loadTopicContent(
  subjectId: string,
  topicId: string,
): Promise<TopicContent | null> {
  const loader = topicModules[`./${subjectId}/topics/${topicId}.ts`];
  return loader ? loader() : null;
}

/** Các chủ đề theo đúng thứ tự học: theo stage, rồi theo order. */
export function getOrderedTopics(subjectId: string): TopicMeta[] {
  const { stages, topics } = getRoadmap(subjectId);
  const stageOrder = new Map(stages.map((s) => [s.id, s.order]));
  return [...topics].sort(
    (a, b) =>
      (stageOrder.get(a.stage) ?? 0) - (stageOrder.get(b.stage) ?? 0) ||
      a.order - b.order,
  );
}
