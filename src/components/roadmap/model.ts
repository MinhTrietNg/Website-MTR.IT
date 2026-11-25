import type { Roadmap, Stage, TopicMeta } from '@/content/types';

/** Mô hình dữ liệu roadmap dùng chung cho sơ đồ cây và danh sách dọc. */

export type TopicStatus = 'done' | 'open' | 'locked';

export const RELEVANCE_LABEL: Record<TopicMeta['hsgRelevance'], string> = {
  core: 'Cốt lõi',
  important: 'Quan trọng',
  advanced: 'Nâng cao',
};

export const STATUS_LABEL: Record<TopicStatus, string> = {
  done: 'Đã học xong',
  open: 'Đang mở',
  locked: 'Chưa mở khoá',
};

export interface StageGroup {
  stage: Stage;
  /** Số thứ tự hiển thị, bắt đầu từ 1. */
  index: number;
  /** Đã sắp theo độ sâu phụ thuộc trong stage, rồi theo `order`. */
  topics: TopicMeta[];
  /** Độ sâu phụ thuộc của từng chủ đề trong nội bộ stage. */
  depth: Map<string, number>;
}

const OTHER_STAGE: Stage = {
  id: '__other',
  title: 'Chủ đề khác',
  goal: '',
  order: Number.MAX_SAFE_INTEGER,
};

/** Chỉ giữ prerequisite trỏ tới chủ đề có thật, bỏ trùng và tự tham chiếu. */
export function validPrereqs(
  topic: TopicMeta,
  byId: Map<string, TopicMeta>,
): string[] {
  const list = Array.isArray(topic.prerequisites) ? topic.prerequisites : [];
  return [...new Set(list)].filter((p) => p !== topic.id && byId.has(p));
}

export function indexTopics(roadmap: Roadmap): Map<string, TopicMeta> {
  return new Map(roadmap.topics.map((t) => [t.id, t]));
}

/** Nhóm chủ đề theo stage (bỏ stage rỗng), chủ đề lạc stage vào nhóm cuối. */
export function groupByStage(roadmap: Roadmap): StageGroup[] {
  const byId = indexTopics(roadmap);
  const stages = [...roadmap.stages].sort((a, b) => a.order - b.order);
  const known = new Set(stages.map((s) => s.id));
  const buckets = new Map<string, TopicMeta[]>();
  for (const t of roadmap.topics) {
    const sid = known.has(t.stage) ? t.stage : OTHER_STAGE.id;
    const arr = buckets.get(sid) ?? [];
    arr.push(t);
    buckets.set(sid, arr);
  }
  if (buckets.has(OTHER_STAGE.id)) stages.push(OTHER_STAGE);

  const groups: StageGroup[] = [];
  for (const stage of stages) {
    const topics = buckets.get(stage.id);
    if (!topics || topics.length === 0) continue;
    const depth = stageDepths(topics, byId);
    const sorted = [...topics].sort(
      (a, b) =>
        (depth.get(a.id) ?? 0) - (depth.get(b.id) ?? 0) || a.order - b.order,
    );
    groups.push({ stage, index: groups.length + 1, topics: sorted, depth });
  }
  return groups;
}

/** Độ sâu = đường phụ thuộc dài nhất trong cùng stage; chống vòng lặp. */
function stageDepths(
  topics: TopicMeta[],
  byId: Map<string, TopicMeta>,
): Map<string, number> {
  const inStage = new Set(topics.map((t) => t.id));
  const memo = new Map<string, number>();
  const visiting = new Set<string>();
  const visit = (id: string): number => {
    const cached = memo.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const t = byId.get(id);
    let d = 0;
    if (t) {
      for (const p of validPrereqs(t, byId)) {
        if (inStage.has(p)) d = Math.max(d, visit(p) + 1);
      }
    }
    visiting.delete(id);
    memo.set(id, d);
    return d;
  };
  topics.forEach((t) => visit(t.id));
  return memo;
}

export function statusOf(
  topic: TopicMeta,
  byId: Map<string, TopicMeta>,
  done: Set<string>,
): TopicStatus {
  if (done.has(topic.id)) return 'done';
  return validPrereqs(topic, byId).every((p) => done.has(p)) ? 'open' : 'locked';
}
