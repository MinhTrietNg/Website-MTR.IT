import { useEffect, useState } from 'react';
import { getOrderedTopics } from './index';
import type {
  ExamKind,
  ExamPriority,
  ExamTopicEntry,
  TopicExamRelevance,
  TopicExtra,
  TopicExtrasFile,
} from './practice-types';
import { subjects } from './subjects';
import type { TopicMeta } from './types';

/**
 * Bộ nạp dữ liệu bổ sung cho chủ đề: `src/content/<chuyên đề>/topic-extras.json`
 * (kỳ thi liên quan, độ ưu tiên, giờ học ghi đè), nạp lười theo chuyên đề và
 * có cache theo chuyên đề.
 */
const extrasModules = import.meta.glob<TopicExtrasFile>('./*/topic-extras.json', {
  import: 'default',
});
const extrasCache = new Map<string, Promise<ReadonlyMap<string, TopicExtra>>>();

const EMPTY: ReadonlyMap<string, TopicExtra> = new Map();
const NO_EXAMS: readonly TopicExamRelevance[] = [];

/** Thứ hạng ưu tiên khi sắp xếp: high trước, low sau. */
const PRIORITY_RANK: Record<ExamPriority, number> = { high: 0, medium: 1, low: 2 };

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Lập chỉ mục dữ liệu bổ sung theo id chủ đề. Bỏ qua mục sai dạng; chủ đề
 * trùng thì giữ mục đầu (script kiểm đã báo lỗi trùng).
 */
export function indexTopicExtras(doc: unknown): ReadonlyMap<string, TopicExtra> {
  const list = isObj(doc) && Array.isArray(doc.topics) ? doc.topics : [];
  const map = new Map<string, TopicExtra>();
  for (const t of list as unknown[]) {
    if (!isObj(t) || typeof t.topic !== 'string' || !Array.isArray(t.exams)) continue;
    if (!map.has(t.topic)) map.set(t.topic, t as unknown as TopicExtra);
  }
  return map.size ? map : EMPTY;
}

/** Chuyên đề có tệp dữ liệu bổ sung hay không (không cần nạp). */
export function hasTopicExtrasFile(subjectId: string): boolean {
  return `./${subjectId}/topic-extras.json` in extrasModules;
}

/** Dữ liệu bổ sung của một chuyên đề theo id chủ đề; Map rỗng nếu thiếu tệp. */
export function loadTopicExtras(
  subjectId: string,
): Promise<ReadonlyMap<string, TopicExtra>> {
  let p = extrasCache.get(subjectId);
  if (!p) {
    const loader = extrasModules[`./${subjectId}/topic-extras.json`];
    // Thiếu tệp hoặc nạp lỗi: coi như không có dữ liệu; lỗi mạng thì cho thử lại.
    p = loader
      ? loader().then(indexTopicExtras, () => {
          extrasCache.delete(subjectId);
          return EMPTY;
        })
      : Promise.resolve(EMPTY);
    extrasCache.set(subjectId, p);
  }
  return p;
}

/** Kỳ thi liên quan của một chủ đề; rỗng nếu chủ đề không có trong extras. */
export function examsOfTopic(
  extras: ReadonlyMap<string, TopicExtra>,
  topicId: string,
): readonly TopicExamRelevance[] {
  return extras.get(topicId)?.exams ?? NO_EXAMS;
}

/** Giờ học của chủ đề: extras ghi đè nếu có, ngược lại lấy từ roadmap. */
export function topicHours(
  meta: Pick<TopicMeta, 'estimatedHours'>,
  extra?: Pick<TopicExtra, 'estimatedHours'>,
): number {
  return extra?.estimatedHours ?? meta.estimatedHours;
}

/** Dữ liệu một chuyên đề cần để gom chủ đề theo kỳ thi. */
export interface ExamTopicSource {
  subjectId: string;
  /** Chủ đề trong roadmap, theo thứ tự học. */
  topics: readonly Pick<TopicMeta, 'id' | 'estimatedHours'>[];
  extras: ReadonlyMap<string, TopicExtra>;
}

/**
 * Hàm thuần: các chủ đề cần cho kỳ thi `exam` trên mọi chuyên đề trong
 * `sources`. Sắp theo ưu tiên (high → low); cùng ưu tiên thì giữ thứ tự
 * chuyên đề rồi thứ tự học. Chủ đề có trong extras mà không có trong roadmap
 * bị bỏ qua.
 */
export function topicsForExam(
  exam: ExamKind,
  sources: readonly ExamTopicSource[],
): ExamTopicEntry[] {
  const out: ExamTopicEntry[] = [];
  for (const { subjectId, topics, extras } of sources) {
    for (const meta of topics) {
      const extra = extras.get(meta.id);
      const hit = extra?.exams.find((e) => e.exam === exam);
      if (!hit) continue;
      out.push({
        subjectId,
        topicId: meta.id,
        priority: hit.priority,
        estimatedHours: topicHours(meta, extra),
      });
    }
  }
  // Array.prototype.sort ổn định nên thứ tự chuyên đề/thứ tự học được giữ.
  return out.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
}

/** Nạp extras của mọi chuyên đề có tệp rồi gom chủ đề theo kỳ thi. */
export async function loadTopicsForExam(exam: ExamKind): Promise<ExamTopicEntry[]> {
  const ids = subjects.map((s) => s.id).filter(hasTopicExtrasFile);
  const sources = await Promise.all(
    ids.map(async (subjectId) => ({
      subjectId,
      topics: getOrderedTopics(subjectId),
      extras: await loadTopicExtras(subjectId),
    })),
  );
  return topicsForExam(exam, sources);
}

/** Chủ đề theo kỳ thi: `undefined` khi đang nạp, mảng (có thể rỗng) khi xong. */
export function useTopicsForExam(exam: ExamKind): ExamTopicEntry[] | undefined {
  const [state, setState] = useState<{
    exam: ExamKind;
    topics: ExamTopicEntry[];
  } | null>(null);
  useEffect(() => {
    let alive = true;
    void loadTopicsForExam(exam).then((topics) => {
      if (alive) setState({ exam, topics });
    });
    return () => {
      alive = false;
    };
  }, [exam]);
  return state?.exam === exam ? state.topics : undefined;
}
