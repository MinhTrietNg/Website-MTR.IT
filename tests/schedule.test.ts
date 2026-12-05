import { describe, expect, it } from 'vitest';
import { loadTopicsForExam } from '@/content/topicExtras';
import type { ExamKind, ExamPriority } from '@/content/practice-types';
import {
  buildSchedule,
  loadScheduleTopics,
  resolvePrereqKeys,
  slowDown,
  topicKey,
  type Schedule,
  type ScheduleInput,
  type ScheduleTopic,
} from '@/lib/schedule';

const EXAMS: ExamKind[] = ['hsg9', 'hsg12', 'voi'];

/** Chủ đề nhỏ tự dựng: mặc định chuyên đề "s", thứ tự theo vị trí. */
function topic(
  topicId: string,
  hours: number,
  priority?: ExamPriority,
  prerequisites: string[] = [],
  extra: Partial<ScheduleTopic> = {},
): ScheduleTopic {
  return {
    subjectId: 's',
    topicId,
    hours,
    prerequisites,
    ...(priority ? { priority } : {}),
    subjectOrder: 0,
    order: topicId.charCodeAt(0),
    ...extra,
  };
}

function input(
  topics: ScheduleTopic[],
  weeks: number,
  hoursPerWeek: number,
  known: string[] = [],
): ScheduleInput {
  return { exam: 'hsg9', weeks, hoursPerWeek, known, topics };
}

/** Dãy khóa theo đúng thứ tự học (tuần, rồi vị trí trong tuần). */
const sequence = (s: Schedule): string[] =>
  s.weeks.flatMap((w) => w.items.map((it) => topicKey(it.subjectId, it.topicId)));

const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);

/** Kiểm các bất biến chung của một lịch. */
function checkInvariants(s: Schedule): void {
  const known = new Set(s.input.known);
  const prereqs = resolvePrereqKeys(s.input.topics);
  const seq = sequence(s);
  const first = new Map<string, number>();
  const last = new Map<string, number>();
  seq.forEach((k, i) => {
    if (!first.has(k)) first.set(k, i);
    last.set(k, i);
  });

  // Không chủ đề nào đứng trước tiên quyết của nó.
  for (const [k, start] of first) {
    for (const p of prereqs.get(k) ?? []) {
      if (known.has(p)) continue;
      expect(last.get(p), `${p} phải học trước ${k}`).toBeDefined();
      expect(last.get(p)!, `${p} phải học trước ${k}`).toBeLessThan(start);
    }
  }
  // Chủ đề đã biết không xuất hiện.
  for (const k of known) {
    expect(first.has(k)).toBe(false);
    expect(s.dropped.some((d) => topicKey(d.subjectId, d.topicId) === k)).toBe(false);
  }
  // Giờ mỗi tuần không vượt hạn và khớp tổng các mục.
  for (const w of s.weeks) {
    expect(w.hours).toBeLessThanOrEqual(w.capacity + 1e-9);
    expect(w.hours).toBeCloseTo(sum(w.items.map((it) => it.hours)), 6);
  }
  // Tổng giờ xếp + bỏ = tổng giờ cần học.
  const placed = sum(s.weeks.map((w) => w.hours));
  const lost = sum(s.dropped.map((d) => d.hours));
  expect(placed + lost).toBeCloseTo(s.totalHours, 6);
}

/** Tổng giờ ứng viên kỳ thi chưa biết cộng các tiên quyết được kéo vào. */
function candidateHours(s: Schedule): number {
  const known = new Set(s.input.known);
  const hours = new Map(
    s.input.topics.map((t) => [topicKey(t.subjectId, t.topicId), t.hours] as const),
  );
  const keys = new Set<string>();
  for (const t of s.input.topics) {
    const k = topicKey(t.subjectId, t.topicId);
    if (t.priority && !known.has(k)) keys.add(k);
  }
  for (const w of s.weeks) {
    for (const it of w.items) {
      if (it.pulled) keys.add(topicKey(it.subjectId, it.topicId));
    }
  }
  for (const d of s.dropped) if (d.pulled) keys.add(topicKey(d.subjectId, d.topicId));
  return sum([...keys].map((k) => hours.get(k) ?? 0));
}

describe('buildSchedule: đồ thị nhỏ', () => {
  it('kéo theo tiên quyết ngoài danh sách kỳ thi, bỏ chủ đề đã biết', () => {
    const topics = [
      topic('a', 2, 'high'),
      topic('b', 3, undefined, ['a']),
      topic('c', 2, 'high', ['b']),
    ];
    const s = buildSchedule(input(topics, 4, 4, ['s/a']));
    checkInvariants(s);
    expect([...new Set(sequence(s))]).toEqual(['s/b', 's/c']);
    const b = s.weeks[0].items[0];
    expect(b.pulled).toBe(true);
    expect(b.priority).toBe('high');
    expect(s.totalHours).toBe(5);
  });

  it('tiên quyết ưu tiên thấp được nâng theo chủ đề cần nó', () => {
    const topics = [
      topic('h', 2, 'high', ['l']),
      topic('l', 2, 'low'),
      topic('m', 2, 'medium'),
    ];
    const s = buildSchedule(input(topics, 3, 2));
    checkInvariants(s);
    expect(sequence(s)).toEqual(['s/l', 's/h', 's/m']);
  });

  it('tra tiên quyết theo id trên chuyên đề khác', () => {
    const topics = [
      topic('x', 1, 'high', ['base'], { subjectId: 's2', subjectOrder: 1 }),
      topic('base', 1, undefined, [], { subjectId: 's1', subjectOrder: 0 }),
    ];
    const s = buildSchedule(input(topics, 1, 5));
    expect(sequence(s)).toEqual(['s1/base', 's2/x']);
    expect(s.warnings).toEqual([]);
  });

  it('chia chủ đề dài qua nhiều tuần, ghi partOf', () => {
    const s = buildSchedule(input([topic('a', 10, 'high')], 3, 4));
    checkInvariants(s);
    expect(s.weeks.map((w) => w.items[0].hours)).toEqual([4, 4, 2]);
    expect(s.weeks.map((w) => w.items[0].partOf)).toEqual([
      { part: 1, total: 3 },
      { part: 2, total: 3 },
      { part: 3, total: 3 },
    ]);
  });

  it('thiếu thời gian: bỏ ưu tiên thấp trước, kèm chủ đề phụ thuộc', () => {
    const topics = [
      topic('a', 4, 'low', [], { subjectOrder: 1 }),
      topic('b', 1, 'low', ['a'], { subjectOrder: 0 }),
      topic('c', 3, 'high'),
    ];
    const s = buildSchedule(input(topics, 2, 3));
    checkInvariants(s);
    expect(sequence(s)).toEqual(['s/c']);
    expect(s.dropped.map((d) => [d.topicId, d.reason])).toEqual([
      ['a', 'thieu-thoi-gian'],
      ['b', 'tien-quyet-bi-bo'],
    ]);
    expect(candidateHours(s)).toBe(s.totalHours);
  });

  it('chu trình tiên quyết: cảnh báo, không treo, vẫn xếp phần còn lại', () => {
    const topics = [
      topic('x', 1, 'high', ['y']),
      topic('y', 1, 'high', ['x']),
      topic('w', 1, 'low', ['x']),
      topic('z', 2, 'medium'),
    ];
    const s = buildSchedule(input(topics, 2, 2));
    checkInvariants(s);
    expect(sequence(s)).toEqual(['s/z']);
    expect(s.dropped.every((d) => d.reason === 'chu-trinh')).toBe(true);
    expect(s.dropped.map((d) => d.topicId).sort()).toEqual(['w', 'x', 'y']);
    expect(s.warnings.some((m) => m.includes('chu trình'))).toBe(true);
  });

  it('không có tuần hoặc giờ: bỏ hết, có cảnh báo', () => {
    const s = buildSchedule(input([topic('a', 2, 'high')], 0, 5));
    checkInvariants(s);
    expect(s.weeks).toEqual([]);
    expect(s.dropped).toHaveLength(1);
    expect(s.warnings.length).toBeGreaterThan(0);
  });

  it('slowDown giữ thứ tự tiên quyết và báo chủ đề bị bỏ thêm', () => {
    const topics = [
      topic('a', 3, 'high'),
      topic('b', 4, 'high', ['a']),
      topic('c', 4, 'medium', ['b']),
      topic('d', 4, 'low'),
    ];
    const s = buildSchedule(input(topics, 4, 4));
    checkInvariants(s);
    expect(s.dropped).toEqual([]);
    const { schedule: slow, newlyDropped } = slowDown(s, 2);
    checkInvariants(slow);
    expect(slow.weeks[0]).toEqual(s.weeks[0]);
    expect(slow.weeks.slice(1).map((w) => w.capacity)).toEqual([3, 3, 3]);
    expect(newlyDropped.map((d) => d.topicId)).toEqual(['d']);
    expect(slow.totalHours).toBe(s.totalHours);
    // b học dở ở tuần 1, phần còn lại tiếp tục ở tuần 2.
    expect(slow.weeks[0].items.at(-1)?.topicId).toBe('b');
    expect(slow.weeks[1].items[0].topicId).toBe('b');
    expect(slow.weeks[1].items[0].hours).toBe(3);
    // Dồn tiếp lần hai vẫn giữ bất biến.
    checkInvariants(slowDown(slow, 3).schedule);
  });
});

describe('buildSchedule: dữ liệu thật', () => {
  it('loadScheduleTopics khớp danh sách của loadTopicsForExam', async () => {
    for (const exam of EXAMS) {
      const topics = await loadScheduleTopics(exam);
      const entries = await loadTopicsForExam(exam);
      const withPriority = topics.filter((t) => t.priority);
      expect(withPriority.length).toBe(entries.length);
      const byKey = new Map(withPriority.map((t) => [topicKey(t.subjectId, t.topicId), t]));
      for (const e of entries) {
        const t = byKey.get(topicKey(e.subjectId, e.topicId));
        expect(t?.priority).toBe(e.priority);
        expect(t?.hours).toBe(e.estimatedHours);
      }
    }
  });

  it('cả 3 kỳ thi: giữ tiên quyết, hạn giờ, tổng giờ, tất định', async () => {
    for (const exam of EXAMS) {
      const topics = await loadScheduleTopics(exam);
      expect(topics.some((t) => t.priority)).toBe(true);
      for (const [weeks, hpw] of [
        [40, 10],
        [8, 5],
        [3, 2.5],
      ] as const) {
        const inp: ScheduleInput = { exam, weeks, hoursPerWeek: hpw, known: [], topics };
        const s = buildSchedule(inp);
        checkInvariants(s);
        expect(candidateHours(s)).toBeCloseTo(s.totalHours, 6);
        expect(buildSchedule(inp)).toEqual(s);
        expect(s.warnings.some((m) => m.includes('chu trình'))).toBe(false);
        const slow = slowDown(s, 2).schedule;
        checkInvariants(slow);
        expect(slowDown(s, 2).schedule).toEqual(slow);
      }
    }
  });

  it('kịch bản mẫu: HSG 9, đã biết nhập môn tới vòng lặp, 12 tuần × 6 giờ', async () => {
    const known = [
      'hello-cpp',
      'variables-io',
      'online-judge',
      'operators-expressions',
      'conditionals',
      'loops',
    ].map((id) => topicKey('cpp-basics', id));
    const topics = await loadScheduleTopics('hsg9');
    const s = buildSchedule({ exam: 'hsg9', weeks: 12, hoursPerWeek: 6, known, topics });
    checkInvariants(s);
    expect(candidateHours(s)).toBeCloseTo(s.totalHours, 6);
    expect(sequence(s).some((k) => known.includes(k))).toBe(false);

    const used = s.weeks.filter((w) => w.items.length).length;
    const placed = new Set(sequence(s)).size;
    const lines = s.weeks.map(
      (w) =>
        `Tuần ${w.index} (${w.hours}/${w.capacity} giờ): ` +
        w.items
          .map((it) => {
            const part = it.partOf ? ` [${it.partOf.part}/${it.partOf.total}]` : '';
            const pulled = it.pulled ? ' *kéo theo' : '';
            return `${it.subjectId}/${it.topicId} ${it.hours}g ${it.priority}${part}${pulled}`;
          })
          .join('; '),
    );
    const byReason = s.dropped.reduce<Record<string, number>>((acc, d) => {
      acc[d.reason] = (acc[d.reason] ?? 0) + 1;
      return acc;
    }, {});
    console.log(
      [
        `Tổng giờ cần học: ${s.totalHours}; tuần dùng: ${used}/12; ` +
          `chủ đề xếp: ${placed}; bị bỏ: ${s.dropped.length} ${JSON.stringify(byReason)}`,
        ...lines,
        `Bỏ: ${s.dropped.map((d) => `${d.topicId}(${d.priority},${d.hours}g)`).join(', ')}`,
        `Cảnh báo: ${s.warnings.join(' | ') || 'không'}`,
      ].join('\n'),
    );
    expect(used).toBeGreaterThan(0);
  });
});

describe('buildSchedule: giờ dư khi còn chủ đề Phải nắm bị bỏ', () => {
  it('không nhận lại chủ đề Nên học vào giờ dư khi chủ đề Phải nắm chưa vừa', () => {
    // Bỏ "b" (4 giờ) để vừa 7 giờ, còn dư 1 giờ: "c" (Nên học, 1 giờ) vừa chỗ
    // nhưng phải để trống vì "b" (Phải nắm) chưa được xếp.
    const s = buildSchedule(
      input([topic('a', 6, 'high'), topic('b', 4, 'high'), topic('c', 1, 'medium')], 1, 7),
    );
    checkInvariants(s);
    expect(sequence(s)).toEqual(['s/a']);
    expect(s.weeks[0].hours).toBe(6);
    expect(s.dropped.map((d) => d.topicId).sort()).toEqual(['b', 'c']);
  });

  it('vẫn nhận lại chủ đề mức thấp khi mọi chủ đề Phải nắm đã xếp', () => {
    const s = buildSchedule(
      input([topic('a', 3, 'high'), topic('b', 5, 'medium'), topic('c', 2, 'medium')], 1, 6),
    );
    checkInvariants(s);
    expect(sequence(s)).toContain('s/a');
    expect(sequence(s)).toContain('s/c');
  });

  it('dữ liệu thật: HSG 9, 1 tuần × 21 giờ chỉ xếp chủ đề Phải nắm', async () => {
    const topics = await loadScheduleTopics('hsg9');
    const s = buildSchedule({ exam: 'hsg9', weeks: 1, hoursPerWeek: 21, known: [], topics });
    checkInvariants(s);
    const items = s.weeks.flatMap((w) => w.items);
    expect(s.dropped.some((d) => d.priority === 'high')).toBe(true);
    expect(items.length).toBeGreaterThan(0);
    expect(items.filter((it) => it.priority !== 'high')).toEqual([]);
  });
});
