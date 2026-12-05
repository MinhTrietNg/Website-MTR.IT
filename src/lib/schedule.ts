import { getOrderedTopics } from '@/content';
import type { ExamKind, ExamPriority } from '@/content/practice-types';
import { subjects } from '@/content/subjects';
import { loadTopicExtras, topicHours } from '@/content/topicExtras';

/**
 * Bộ xếp lịch học theo tuần cho một kỳ thi. Hàm thuần, tất định: cùng đầu vào
 * luôn cho cùng lịch (không ngẫu nhiên, không phụ thuộc thứ tự duyệt Map/Set
 * ngoài thứ tự chèn).
 *
 * Quy tắc:
 * - Bỏ chủ đề đã biết (khóa "subjectId/topicId").
 * - Không xếp chủ đề nào trước tiên quyết của nó. Tiên quyết chưa biết mà không
 *   thuộc danh sách kỳ thi được kéo vào (`pulled`).
 * - Trong các chủ đề đã sẵn sàng: ưu tiên high → medium → low, rồi thứ tự
 *   chuyên đề, rồi thứ tự học. Tiên quyết mang ưu tiên cao nhất của các chủ
 *   đề cần nó, để chủ đề low không chặn chủ đề high.
 * - Mỗi tuần không vượt số giờ cho phép; chủ đề dài thì chia qua nhiều tuần.
 * - Thiếu thời gian: bỏ chủ đề ưu tiên thấp trước (kèm các chủ đề phụ thuộc).
 * - Chu trình tiên quyết: cảnh báo và bỏ các chủ đề dính chu trình.
 */

/** Một chủ đề ứng viên (hoặc chủ đề tra cứu để kéo theo tiên quyết). */
export interface ScheduleTopic {
  subjectId: string;
  topicId: string;
  /** Số giờ học ước lượng. */
  hours: number;
  /**
   * Tiên quyết: id chủ đề như trong roadmap (tra trên mọi chuyên đề, ưu tiên
   * cùng chuyên đề) hoặc khóa đầy đủ "subjectId/topicId".
   */
  prerequisites: readonly string[];
  /** Ưu tiên với kỳ thi; bỏ trống nếu chủ đề chỉ dùng để kéo theo tiên quyết. */
  priority?: ExamPriority;
  /** Thứ tự chuyên đề (nhỏ học trước). */
  subjectOrder: number;
  /** Thứ tự học trong chuyên đề (nhỏ học trước). */
  order: number;
}

export interface ScheduleInput {
  exam: ExamKind;
  weeks: number;
  hoursPerWeek: number;
  /** Khóa "subjectId/topicId" của chủ đề đã biết. */
  known: readonly string[];
  topics: readonly ScheduleTopic[];
}

/** Phần thứ `part` trên tổng `total` phần của một chủ đề bị chia qua nhiều tuần. */
export interface SchedulePart {
  part: number;
  total: number;
}

export interface ScheduleItem {
  subjectId: string;
  topicId: string;
  hours: number;
  priority: ExamPriority;
  /** Có mặt khi chủ đề bị chia qua nhiều tuần. */
  partOf?: SchedulePart;
  /** Chủ đề không thuộc danh sách kỳ thi, được kéo theo vì là tiên quyết. */
  pulled?: true;
}

export interface ScheduleWeek {
  /** Số thứ tự tuần, bắt đầu từ 1. */
  index: number;
  /** Số giờ tối đa của tuần. */
  capacity: number;
  /** Số giờ đã xếp. */
  hours: number;
  items: ScheduleItem[];
}

/** Lý do bỏ chủ đề. */
export type DropReason = 'thieu-thoi-gian' | 'tien-quyet-bi-bo' | 'chu-trinh';

export const DROP_REASON_LABEL: Record<DropReason, string> = {
  'thieu-thoi-gian': 'không đủ thời gian',
  'tien-quyet-bi-bo': 'tiên quyết bị bỏ',
  'chu-trinh': 'chu trình tiên quyết',
};

/** Nhãn của chủ đề được kéo vào vì là tiên quyết. */
export const PULLED_LABEL = 'kéo theo tiên quyết';

export interface DroppedTopic {
  subjectId: string;
  topicId: string;
  hours: number;
  priority: ExamPriority;
  reason: DropReason;
  pulled?: true;
}

export interface Schedule {
  /** Đầu vào gốc (giữ lại để `slowDown` dồn lịch). */
  input: ScheduleInput;
  weeks: ScheduleWeek[];
  /** Theo thứ tự bị bỏ: ưu tiên thấp trước, chu trình sau cùng. */
  dropped: DroppedTopic[];
  /** Tổng giờ của mọi chủ đề cần học (đã xếp + bị bỏ). */
  totalHours: number;
  warnings: string[];
}

export interface SlowDownResult {
  schedule: Schedule;
  /** Chủ đề bị bỏ thêm so với lịch cũ. */
  newlyDropped: DroppedTopic[];
}

/** Tỉ lệ số giờ còn lại mỗi tuần khi học sinh báo đang chậm. */
export const SLOW_DOWN_RATIO = 0.75;

const EPS = 1e-9;
const RANK: Record<ExamPriority, number> = { high: 0, medium: 1, low: 2 };
const BY_RANK: readonly ExamPriority[] = ['high', 'medium', 'low'];

/** Làm tròn để tránh sai số dấu phẩy động khi cộng trừ giờ. */
const round = (x: number): number => Math.round(x * 1e6) / 1e6;

export const topicKey = (subjectId: string, topicId: string): string =>
  `${subjectId}/${topicId}`;

/**
 * Tra tiên quyết của mọi chủ đề thành khóa đầy đủ. Id trần: ưu tiên chủ đề
 * cùng chuyên đề, không có thì lấy chủ đề đầu tiên trùng id trong `topics`.
 * Tiên quyết không tra được thì bỏ qua và báo qua `onMissing`.
 */
export function resolvePrereqKeys(
  topics: readonly ScheduleTopic[],
  onMissing?: (key: string, prereq: string) => void,
): Map<string, string[]> {
  const keys = new Set<string>();
  const byId = new Map<string, string>();
  for (const t of topics) {
    const key = topicKey(t.subjectId, t.topicId);
    keys.add(key);
    if (!byId.has(t.topicId)) byId.set(t.topicId, key);
  }
  const out = new Map<string, string[]>();
  for (const t of topics) {
    const key = topicKey(t.subjectId, t.topicId);
    if (out.has(key)) continue;
    const list: string[] = [];
    for (const p of t.prerequisites) {
      const same = topicKey(t.subjectId, p);
      let hit: string | undefined;
      if (p.includes('/')) hit = keys.has(p) ? p : undefined;
      else hit = keys.has(same) ? same : byId.get(p);
      if (hit === undefined) onMissing?.(key, p);
      else if (hit !== key && !list.includes(hit)) list.push(hit);
    }
    out.set(key, list);
  }
  return out;
}

interface Node {
  key: string;
  topic: ScheduleTopic;
  hours: number;
  pulled: boolean;
  /** Tiên quyết còn phải học (đã bỏ chủ đề đã biết). */
  prereqs: string[];
  dependents: string[];
  /** Thứ hạng ưu tiên hiệu lực (0 = high). */
  rank: number;
}

/** Thứ tự ưu tiên khi xếp: rank, chuyên đề, thứ tự học, rồi khóa. */
function prefer(a: Node, b: Node): number {
  return (
    a.rank - b.rank ||
    a.topic.subjectOrder - b.topic.subjectOrder ||
    a.topic.order - b.topic.order ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
  );
}

/** Đánh số phần cho chủ đề xuất hiện ở nhiều tuần (ghi đè `partOf` cũ). */
function numberParts(weeks: ScheduleWeek[]): void {
  const count = new Map<string, number>();
  for (const w of weeks) {
    for (const it of w.items) {
      const k = topicKey(it.subjectId, it.topicId);
      count.set(k, (count.get(k) ?? 0) + 1);
    }
  }
  const seen = new Map<string, number>();
  for (const w of weeks) {
    for (const it of w.items) {
      const k = topicKey(it.subjectId, it.topicId);
      const total = count.get(k) ?? 1;
      delete it.partOf;
      if (total > 1) {
        const part = (seen.get(k) ?? 0) + 1;
        seen.set(k, part);
        it.partOf = { part, total };
      }
    }
  }
}

/** Lõi xếp lịch trên một dãy tuần có sức chứa cho trước. */
function plan(input: ScheduleInput, capacities: number[], firstIndex: number): Schedule {
  const warnings: string[] = [];
  const known = new Set(input.known);
  const byKey = new Map<string, ScheduleTopic>();
  for (const t of input.topics) {
    const k = topicKey(t.subjectId, t.topicId);
    if (!byKey.has(k)) byKey.set(k, t);
  }
  const missing = new Set<string>();
  const prereqOf = resolvePrereqKeys(input.topics, (k, p) => {
    const msg = `Không tìm thấy tiên quyết "${p}" của ${k}; bỏ qua.`;
    if (!missing.has(msg)) missing.add(msg);
  });

  // 1. Gom chủ đề cần học: ứng viên của kỳ thi + tiên quyết chưa biết.
  const nodes = new Map<string, Node>();
  const visit = (key: string): void => {
    if (known.has(key) || nodes.has(key)) return;
    const topic = byKey.get(key);
    if (!topic) return;
    const prereqs = (prereqOf.get(key) ?? []).filter((p) => !known.has(p));
    nodes.set(key, {
      key,
      topic,
      hours: Math.max(0, topic.hours),
      pulled: topic.priority === undefined,
      prereqs,
      dependents: [],
      rank: topic.priority ? RANK[topic.priority] : RANK.low,
    });
    for (const p of prereqs) visit(p);
  };
  for (const t of input.topics) {
    if (t.priority) visit(topicKey(t.subjectId, t.topicId));
  }
  for (const n of nodes.values()) {
    for (const p of n.prereqs) nodes.get(p)?.dependents.push(n.key);
  }
  warnings.push(...missing);

  // 2. Ưu tiên hiệu lực: tiên quyết lấy ưu tiên cao nhất của chủ đề cần nó.
  const done = new Set<string>();
  const onStack = new Set<string>();
  const lift = (n: Node): number => {
    if (done.has(n.key) || onStack.has(n.key)) return n.rank;
    onStack.add(n.key);
    for (const d of n.dependents) {
      const dn = nodes.get(d);
      if (dn) n.rank = Math.min(n.rank, lift(dn));
    }
    onStack.delete(n.key);
    done.add(n.key);
    return n.rank;
  };
  for (const n of nodes.values()) lift(n);

  // 3. Sắp topo (Kahn), mỗi bước chọn chủ đề sẵn sàng được ưu tiên nhất.
  const indeg = new Map<string, number>();
  for (const n of nodes.values()) indeg.set(n.key, n.prereqs.length);
  const ready: Node[] = [...nodes.values()].filter((n) => n.prereqs.length === 0);
  const topo: Node[] = [];
  while (ready.length) {
    let best = 0;
    for (let i = 1; i < ready.length; i++) if (prefer(ready[i], ready[best]) < 0) best = i;
    const n = ready.splice(best, 1)[0];
    topo.push(n);
    for (const d of n.dependents) {
      const left = (indeg.get(d) ?? 0) - 1;
      indeg.set(d, left);
      if (left === 0) ready.push(nodes.get(d) as Node);
    }
  }
  const inTopo = new Set(topo.map((n) => n.key));
  const cyclic = [...nodes.values()].filter((n) => !inTopo.has(n.key)).sort(prefer);
  if (cyclic.length) {
    const names = cyclic.slice(0, 5).map((n) => n.key).join(', ');
    const more = cyclic.length > 5 ? ', …' : '';
    warnings.push(
      `Phát hiện chu trình tiên quyết: bỏ ${cyclic.length} chủ đề (${names}${more}).`,
    );
  }

  // 4. Thiếu thời gian: bỏ chủ đề ưu tiên thấp trước, kèm chủ đề phụ thuộc.
  const capacity = round(capacities.reduce((s, c) => s + c, 0));
  const kept = new Set(inTopo);
  const reason = new Map<string, DropReason>();
  const order: string[] = [];
  let total = round(topo.reduce((s, n) => s + n.hours, 0));
  const dropWithDependents = (n: Node, why: DropReason): void => {
    if (!kept.has(n.key)) return;
    kept.delete(n.key);
    reason.set(n.key, why);
    order.push(n.key);
    total = round(total - n.hours);
    for (const d of n.dependents) {
      const dn = nodes.get(d);
      if (dn) dropWithDependents(dn, 'tien-quyet-bi-bo');
    }
  };
  const dropOrder = [...topo].sort((a, b) => prefer(b, a));
  for (const n of dropOrder) {
    if (total <= capacity + EPS) break;
    dropWithDependents(n, 'thieu-thoi-gian');
  }
  // Còn giờ trống thì nhận lại chủ đề đã bỏ nếu vừa, từng mức ưu tiên một (trong
  // cùng mức theo thứ tự topo). Mức nào còn chủ đề bị bỏ thì dừng: giờ dư để
  // trống cho ôn lại, không nhường cho chủ đề mức thấp hơn (vd. "Nên học" khi
  // còn chủ đề "Phải nắm" chưa xếp). Tiên quyết có thứ hạng không thấp hơn chủ
  // đề cần nó nên đã được xét trước.
  const ranks = [...new Set(topo.map((n) => n.rank))].sort((a, b) => a - b);
  for (const r of ranks) {
    let complete = true;
    for (const n of topo) {
      if (n.rank !== r || kept.has(n.key)) continue;
      if (
        !n.prereqs.every((p) => kept.has(p)) ||
        total + n.hours > capacity + EPS
      ) {
        complete = false;
        continue;
      }
      kept.add(n.key);
      reason.delete(n.key);
      total = round(total + n.hours);
    }
    if (!complete) break;
  }

  // 5. Xếp tuần tự vào các tuần, chia chủ đề dài qua nhiều tuần.
  const weeks: ScheduleWeek[] = capacities.map((c, i) => ({
    index: firstIndex + i,
    capacity: round(c),
    hours: 0,
    items: [],
  }));
  const priorityOf = (n: Node): ExamPriority =>
    n.topic.priority ?? BY_RANK[n.rank] ?? 'low';
  const itemOf = (n: Node, hours: number): ScheduleItem => ({
    subjectId: n.topic.subjectId,
    topicId: n.topic.topicId,
    hours,
    priority: priorityOf(n),
    ...(n.pulled ? { pulled: true as const } : {}),
  });
  let w = 0;
  const free = (i: number): number => round(weeks[i].capacity - weeks[i].hours);
  for (const n of topo) {
    if (!kept.has(n.key)) continue;
    while (w < weeks.length && free(w) <= EPS) w++;
    if (w >= weeks.length) {
      // Chỉ xảy ra với chủ đề 0 giờ khi không còn tuần nào.
      kept.delete(n.key);
      reason.set(n.key, 'thieu-thoi-gian');
      order.push(n.key);
      continue;
    }
    if (n.hours <= EPS) {
      weeks[w].items.push(itemOf(n, 0));
      continue;
    }
    let rem = n.hours;
    while (rem > EPS && w < weeks.length) {
      const take = round(Math.min(rem, free(w)));
      if (take > EPS) {
        weeks[w].items.push(itemOf(n, take));
        weeks[w].hours = round(weeks[w].hours + take);
        rem = round(rem - take);
      }
      if (rem > EPS) w++;
    }
  }
  numberParts(weeks);

  // 6. Danh sách bị bỏ: theo thứ tự bỏ, chu trình sau cùng.
  const droppedOf = (n: Node, why: DropReason): DroppedTopic => ({
    subjectId: n.topic.subjectId,
    topicId: n.topic.topicId,
    hours: n.hours,
    priority: priorityOf(n),
    reason: why,
    ...(n.pulled ? { pulled: true as const } : {}),
  });
  const dropped: DroppedTopic[] = [];
  for (const k of order) {
    const why = reason.get(k);
    const n = nodes.get(k);
    if (why && n && !kept.has(k)) dropped.push(droppedOf(n, why));
  }
  for (const n of cyclic) dropped.push(droppedOf(n, 'chu-trinh'));
  const lost = dropped.filter((d) => d.reason !== 'chu-trinh');
  if (lost.length) {
    const h = round(lost.reduce((s, d) => s + d.hours, 0));
    warnings.push(`Không đủ thời gian: bỏ ${lost.length} chủ đề (${h} giờ).`);
  }

  const totalHours = round([...nodes.values()].reduce((s, n) => s + n.hours, 0));
  return { input, weeks, dropped, totalHours, warnings };
}

/** Xếp lịch học theo tuần cho kỳ thi (hàm thuần, tất định). */
export function buildSchedule(input: ScheduleInput): Schedule {
  const n = Number.isFinite(input.weeks) ? Math.max(0, Math.floor(input.weeks)) : 0;
  const h = Number.isFinite(input.hoursPerWeek) ? Math.max(0, input.hoursPerWeek) : 0;
  const schedule = plan(input, Array.from({ length: n }, () => h), 1);
  if (n === 0 || h === 0) {
    schedule.warnings.unshift('Số tuần hoặc số giờ mỗi tuần bằng 0: không xếp được.');
  }
  return schedule;
}

/**
 * Học sinh báo "em đang chậm" từ tuần `fromWeek`: giữ nguyên các tuần trước,
 * dồn phần còn lại vào các tuần từ `fromWeek` với 75% số giờ. Chủ đề đã học
 * xong coi như đã biết; chủ đề học dở chỉ còn phần giờ chưa học.
 */
export function slowDown(schedule: Schedule, fromWeek: number): SlowDownResult {
  const n = schedule.weeks.length;
  const from = Math.min(Math.max(1, Math.floor(fromWeek) || 1), n + 1);
  if (from > n) return { schedule, newlyDropped: [] };

  const prefix = schedule.weeks.slice(0, from - 1).map((w) => ({
    ...w,
    items: w.items.map((it) => ({ ...it })),
  }));
  const learnt = new Map<string, number>();
  for (const w of prefix) {
    for (const it of w.items) {
      const k = topicKey(it.subjectId, it.topicId);
      learnt.set(k, round((learnt.get(k) ?? 0) + it.hours));
    }
  }
  const { input } = schedule;
  const known = [...input.known];
  const topics = input.topics.map((t) => {
    const k = topicKey(t.subjectId, t.topicId);
    const d = learnt.get(k);
    if (d === undefined) return t;
    const left = round(Math.max(0, t.hours - d));
    if (left <= EPS && !known.includes(k)) known.push(k);
    return { ...t, hours: left };
  });
  const caps = schedule.weeks.slice(from - 1).map((w) => round(w.capacity * SLOW_DOWN_RATIO));
  const rest = plan({ ...input, known, topics }, caps, from);

  const weeks = [...prefix, ...rest.weeks];
  numberParts(weeks);
  const prefixHours = round(prefix.reduce((s, w) => s + w.hours, 0));
  const before = new Set(schedule.dropped.map((d) => topicKey(d.subjectId, d.topicId)));
  const newlyDropped = rest.dropped.filter(
    (d) => !before.has(topicKey(d.subjectId, d.topicId)),
  );
  return {
    schedule: {
      input,
      weeks,
      dropped: rest.dropped,
      totalHours: round(prefixHours + rest.totalHours),
      warnings: [
        `Đã giảm còn ${SLOW_DOWN_RATIO * 100}% số giờ từ tuần ${from}.`,
        ...rest.warnings,
      ],
    },
    newlyDropped,
  };
}

/**
 * Gom ứng viên cho `buildSchedule`: mọi chủ đề trên mọi chuyên đề (để kéo
 * theo tiên quyết), chủ đề thuộc kỳ thi `exam` có `priority`. Giờ học theo
 * `topicHours` (extras ghi đè roadmap), giống `loadTopicsForExam`.
 */
export async function loadScheduleTopics(exam: ExamKind): Promise<ScheduleTopic[]> {
  const perSubject = await Promise.all(
    subjects.map(async (s, subjectOrder) => {
      const extras = await loadTopicExtras(s.id);
      return getOrderedTopics(s.id).map((meta, order): ScheduleTopic => {
        const extra = extras.get(meta.id);
        const hit = extra?.exams.find((e) => e.exam === exam);
        return {
          subjectId: s.id,
          topicId: meta.id,
          hours: topicHours(meta, extra),
          prerequisites: meta.prerequisites,
          ...(hit ? { priority: hit.priority } : {}),
          subjectOrder,
          order,
        };
      });
    }),
  );
  return perSubject.flat();
}
