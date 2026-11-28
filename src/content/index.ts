import type { Problem, Roadmap, TopicContent, TopicMeta } from './types';

/**
 * Bộ nạp nội dung theo chuyên đề.
 *
 * Quy ước thư mục: `src/content/<subjectId>/roadmap.json`,
 * `src/content/<subjectId>/problems.json` và mỗi chủ đề một file
 * `src/content/<subjectId>/topics/<topicId>.ts` (export default TopicContent).
 * Roadmap nạp sẵn; bài tập và nội dung chủ đề nạp lười theo trang.
 */
const roadmapModules = import.meta.glob<Roadmap>('./*/roadmap.json', {
  eager: true,
  import: 'default',
});
// Bài tập nạp lười theo chuyên đề (khá nặng), có cache để lần sau trả ngay.
const problemModules = import.meta.glob<{ problems: Problem[] }>(
  './*/problems.json',
  { import: 'default' },
);
const problemCache = new Map<string, Problem[]>();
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

function pick(all: Problem[], topicId?: string): Problem[] {
  return topicId ? all.filter((p) => p.topic === topicId) : all;
}

/** Bài tập đã nạp sẵn trong cache; `undefined` nếu chuyên đề chưa được nạp. */
export function getCachedProblems(
  subjectId: string,
  topicId?: string,
): Problem[] | undefined {
  const all = problemCache.get(subjectId);
  return all && pick(all, topicId);
}

/** Nạp bài tập của một chuyên đề (lọc theo chủ đề nếu có). */
export async function loadProblems(
  subjectId: string,
  topicId?: string,
): Promise<Problem[]> {
  let all = problemCache.get(subjectId);
  if (!all) {
    const loader = problemModules[`./${subjectId}/problems.json`];
    all = loader ? ((await loader()).problems ?? []) : [];
    problemCache.set(subjectId, all);
  }
  return pick(all, topicId);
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
