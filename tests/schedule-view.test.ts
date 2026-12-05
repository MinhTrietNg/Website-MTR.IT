import { describe, expect, it } from 'vitest';
import type { ExamPriority } from '@/content/practice-types';
import {
  parseProfile,
  serializeProfile,
  type LearnerProfile,
} from '@/lib/learnerProfile';
import { buildSchedule, slowDown, type ScheduleTopic } from '@/lib/schedule';
import {
  appliedHours,
  currentWeek,
  doneTopicKeys,
  droppedHigh,
  formatHours,
  hoursToFitHigh,
  scheduleForProfile,
  scheduleInputFromProfile,
  scheduleToText,
  slowDownChange,
  sortDropped,
  joinTitles,
  summarizeSchedule,
  unscheduledNotice,
  weekHoursLabel,
  examUnlocks,
  weekReasons,
  weekSummaries,
} from '@/lib/scheduleView';

/** Chủ đề nhỏ tự dựng trong chuyên đề "s". */
function topic(
  topicId: string,
  hours: number,
  priority: ExamPriority,
  prerequisites: string[] = [],
): ScheduleTopic {
  return {
    subjectId: 's',
    topicId,
    hours,
    prerequisites,
    priority,
    subjectOrder: 0,
    order: topicId.charCodeAt(0),
  };
}

const TOPICS: ScheduleTopic[] = [
  topic('a', 4, 'high'),
  topic('b', 4, 'high', ['a']),
  topic('c', 4, 'medium'),
  topic('d', 4, 'low'),
];

const PROFILE: LearnerProfile = {
  exam: 'hsg12',
  grade: 10,
  weeks: 2,
  hoursPerWeek: 3,
  known: [],
  pace: 'vua',
};

const title = (s: string, t: string) => `${s}-${t}`;

describe('scheduleInputFromProfile', () => {
  it('lấy kỳ thi, số tuần, số giờ và bản sao danh sách đã biết', () => {
    const p = { ...PROFILE, known: ['s/a'] };
    const input = scheduleInputFromProfile(p, TOPICS);
    expect(input).toMatchObject({ exam: 'hsg12', weeks: 2, hoursPerWeek: 3 });
    expect(input.known).toEqual(['s/a']);
    expect(input.known).not.toBe(p.known);
    expect(input.topics).toBe(TOPICS);
  });

  it('áp lần lượt các lần "chậm" đã lưu', () => {
    const p = { ...PROFILE, weeks: 4, hoursPerWeek: 4, slowDowns: [2] };
    const base = buildSchedule(scheduleInputFromProfile(p, TOPICS));
    const want = slowDown(base, 2);
    const got = scheduleForProfile(p, TOPICS);
    expect(got.schedule.weeks).toEqual(want.schedule.weeks);
    expect(got.newlyDropped).toEqual(want.newlyDropped);
    expect(got.base.weeks).toEqual(base.weeks);
  });
});

describe('summarizeSchedule', () => {
  it('đếm tuần dùng, giờ xếp, chủ đề và chủ đề bị bỏ theo ưu tiên', () => {
    const s = buildSchedule(scheduleInputFromProfile(PROFILE, TOPICS));
    const sum = summarizeSchedule(s);
    // Sức chứa 6 giờ: chỉ giữ a (4 giờ); b, c, d bị bỏ.
    expect(sum).toEqual({
      weeksUsed: 2,
      weeks: 2,
      hoursPlanned: 4,
      topicCount: 1,
      dropped: 3,
      droppedByPriority: { high: 1, medium: 1, low: 1 },
    });
  });

  it('lịch đủ giờ thì không bỏ chủ đề nào', () => {
    const s = buildSchedule(scheduleInputFromProfile({ ...PROFILE, hoursPerWeek: 8 }, TOPICS));
    const sum = summarizeSchedule(s);
    expect(sum.dropped).toBe(0);
    expect(sum.topicCount).toBe(4);
    expect(sum.hoursPlanned).toBe(16);
  });
});

describe('currentWeek', () => {
  const start = '2026-11-01T00:00:00.000Z';
  const at = (days: number) => new Date(Date.parse(start) + days * 86_400_000);

  it('ngày 0–6 là tuần 1, ngày 7 sang tuần 2', () => {
    expect(currentWeek(start, 4, at(0))).toEqual({ index: 1, status: 'trong' });
    expect(currentWeek(start, 4, at(6.9))).toEqual({ index: 1, status: 'trong' });
    expect(currentWeek(start, 4, at(7))).toEqual({ index: 2, status: 'trong' });
    expect(currentWeek(start, 4, at(27))).toEqual({ index: 4, status: 'trong' });
  });

  it('trước tuần 1: mở tuần 1', () => {
    expect(currentWeek(start, 4, at(-1))).toEqual({ index: 1, status: 'truoc' });
    expect(currentWeek(undefined, 4, at(0))).toEqual({ index: 1, status: 'truoc' });
    expect(currentWeek('không phải ngày', 4, at(0))).toEqual({ index: 1, status: 'truoc' });
  });

  it('sau tuần cuối: giữ tuần cuối, báo trạng thái sau', () => {
    expect(currentWeek(start, 4, at(28))).toEqual({ index: 4, status: 'sau' });
    expect(currentWeek(start, 4, at(400))).toEqual({ index: 4, status: 'sau' });
  });
});

describe('appliedHours', () => {
  const p = { ...PROFILE, weeks: 4, hoursPerWeek: 4, slowDowns: [3] };
  const { schedule } = scheduleForProfile(p, TOPICS);

  it('trước lần giảm là giờ gốc, từ tuần giảm là 75%', () => {
    expect(appliedHours(schedule, { index: 2, status: 'trong' }, 4)).toBe(4);
    expect(appliedHours(schedule, { index: 3, status: 'trong' }, 4)).toBe(3);
  });

  it('qua tuần cuối vẫn lấy giờ đã giảm của tuần cuối', () => {
    const late = currentWeek('2026-01-01', 4, new Date('2027-01-01'));
    expect(late.status).toBe('sau');
    expect(appliedHours(schedule, late, 4)).toBe(3);
  });

  it('số tuần vượt quá lịch thì lấy tuần cuối, không rơi về giờ của hồ sơ', () => {
    expect(appliedHours(schedule, { index: 9, status: 'sau' }, 4)).toBe(3);
  });

  it('lịch không có tuần nào thì trả giờ của hồ sơ', () => {
    const empty = buildSchedule(scheduleInputFromProfile({ ...PROFILE, weeks: 0 }, TOPICS));
    expect(appliedHours(empty, { index: 1, status: 'truoc' }, 5)).toBe(5);
  });
});

describe('hoursToFitHigh', () => {
  it('là số giờ nhỏ nhất làm hết chủ đề Phải nắm bị bỏ', () => {
    const input = scheduleInputFromProfile(PROFILE, TOPICS);
    expect(droppedHigh(buildSchedule(input)).length).toBeGreaterThan(0);
    const h = hoursToFitHigh(input);
    expect(h).toBe(4);
    const at = (x: number) => droppedHigh(buildSchedule({ ...input, hoursPerWeek: x }));
    expect(at(h as number)).toEqual([]);
    expect(at((h as number) - 1).length).toBeGreaterThan(0);
  });

  it('đã đủ thì trả giờ hiện tại; quá trần thì null', () => {
    const ok = scheduleInputFromProfile({ ...PROFILE, hoursPerWeek: 5 }, TOPICS);
    expect(hoursToFitHigh(ok)).toBe(5);
    const big = [topic('a', 500, 'high')];
    expect(hoursToFitHigh(scheduleInputFromProfile(PROFILE, big), 40)).toBeNull();
  });
});

describe('doneTopicKeys và scheduleToText', () => {
  const s = buildSchedule(
    scheduleInputFromProfile({ ...PROFILE, weeks: 3, hoursPerWeek: 3 }, TOPICS),
  );
  const isDone = (sub: string, t: string) => sub === 's' && t === 'a';

  it('chỉ đánh dấu chủ đề có trong lịch và đã học', () => {
    expect([...doneTopicKeys(s, isDone)]).toEqual(['s/a']);
  });

  it('xuất từng tuần, nhãn ưu tiên, phần, dấu đã học và khối chưa xếp', () => {
    const text = scheduleToText(s, { heading: 'Lịch', title, isDone });
    const lines = text.split('\n');
    expect(lines[0]).toBe('Lịch');
    expect(lines[1]).toBe('3 tuần · 8 giờ · 2 chủ đề');
    expect(text).toContain('Tuần 1 · 3 giờ · 1 chủ đề');
    // Mỗi tuần cách tuần trước một dòng trống khi dán ra chỗ khác.
    expect(text).toContain('\n\nTuần 2 · ');
    expect(text).toContain('\n\nTuần 3 · ');
    expect(text).toContain('- s-a: 3 giờ [Phải nắm, buổi 1/2 của chủ đề này] ✓ đã học');
    expect(text).toContain('- s-b: 2 giờ [Phải nắm, buổi 1/2 của chủ đề này]');
    expect(text).toContain('Chưa xếp được (2):');
    // Sắp Nên học trước Học thêm; lý do "không đủ thời gian" không ghi.
    expect(text).toContain(
      '- s-c: 4 giờ [Nên học]\n- s-d: 4 giờ [Học thêm nếu dư giờ]',
    );
    expect(text).not.toContain('không đủ thời gian');
    expect(text).not.toMatch(/s-b.*đã học/);
  });

  it('định dạng giờ lẻ bằng dấu phẩy', () => {
    expect(formatHours(2.25)).toBe('2,3');
    expect(formatHours(3)).toBe('3');
  });
});

describe('slowDownChange', () => {
  it('chủ đề học dở bị cắt phần còn lại không tính là bỏ khỏi lịch', () => {
    const topics = [topic('a', 2, 'high'), topic('b', 4, 'low')];
    const s = buildSchedule(
      scheduleInputFromProfile({ ...PROFILE, weeks: 2, hoursPerWeek: 3 }, topics),
    );
    const r = slowDown(s, 2);
    // `newlyDropped` đếm b dù b vẫn còn buổi 1 ở tuần 1: đây là chỗ lệch.
    expect(r.newlyDropped.map((d) => d.topicId)).toEqual(['b']);
    const c = slowDownChange(s, r.schedule);
    expect(c).toEqual({ removed: 0, droppedBefore: 0, droppedAfter: 1 });
    expect(c.removed).toBe(
      summarizeSchedule(s).topicCount - summarizeSchedule(r.schedule).topicCount,
    );
  });

  it('đếm đúng chủ đề rời khỏi lịch', () => {
    const s = buildSchedule(
      scheduleInputFromProfile({ ...PROFILE, weeks: 4, hoursPerWeek: 4 }, TOPICS),
    );
    const r = slowDown(s, 1);
    const c = slowDownChange(s, r.schedule);
    expect(c.removed).toBe(
      summarizeSchedule(s).topicCount - summarizeSchedule(r.schedule).topicCount,
    );
    expect(c.droppedAfter - c.droppedBefore).toBe(c.removed);
  });

  it('weekHoursLabel và sortDropped', () => {
    expect(weekHoursLabel({ hours: 6, capacity: 6 })).toBe('6 giờ');
    expect(weekHoursLabel({ hours: 4.5, capacity: 6 })).toBe('4,5/6 giờ');
    const s = buildSchedule(scheduleInputFromProfile(PROFILE, TOPICS));
    expect(sortDropped(s.dropped).map((d) => d.priority)).toEqual(['high', 'medium', 'low']);
  });
});

describe('trường tùy chọn của hồ sơ', () => {
  it('đọc được bản lưu cũ không có trường mới', () => {
    const p = parseProfile(serializeProfile(PROFILE));
    expect(p).not.toBeNull();
    expect(p?.savedAt).toBeUndefined();
    expect(p?.slowDowns).toBeUndefined();
  });

  it('giữ ngày lưu và các lần chậm hợp lệ, bỏ giá trị sai', () => {
    const raw = JSON.stringify({
      version: 1,
      profile: { ...PROFILE, savedAt: '2026-11-01T00:00:00.000Z', slowDowns: [2, 0, 'x', 3] },
    });
    const p = parseProfile(raw);
    expect(p?.savedAt).toBe('2026-11-01T00:00:00.000Z');
    expect(p?.slowDowns).toEqual([2, 3]);
    const bad = parseProfile(
      JSON.stringify({ version: 1, profile: { ...PROFILE, savedAt: 'hôm qua' } }),
    );
    expect(bad?.savedAt).toBeUndefined();
  });
});

describe('unscheduledNotice', () => {
  const base = {
    weeks: 12,
    hoursPerWeek: 6,
    dropped: 47,
    highTitles: ['Quy hoạch động', 'Đồ thị'],
    maxHours: 40,
    examLabel: 'HSG lớp 9',
  };

  it('nói rõ là phần ngoài số tuần đã chọn, không phải sẽ trượt', () => {
    const n = unscheduledNotice({ ...base, highTitles: [] });
    expect(n.title).toBe('Với 6 giờ/tuần trong 12 tuần, 47 chủ đề nằm ngoài lịch em đã chọn.');
    expect(n.lines).toHaveLength(1);
    expect(n.lines[0]).toContain('không có nghĩa là em sẽ trượt');
  });

  it('nêu tên chủ đề Phải nắm và số giờ cần thêm mỗi tuần', () => {
    const n = unscheduledNotice({ ...base, needHours: 8 });
    expect(n.lines[1]).toContain('2 chủ đề mức Phải nắm: “Quy hoạch động” và “Đồ thị”');
    expect(n.lines[1]).toContain('kỳ thi HSG lớp 9');
    expect(n.lines[2]).toBe(
      'Để xếp đủ 2 chủ đề này, em cần 8 giờ mỗi tuần, tức thêm 2 giờ mỗi tuần.',
    );
  });

  it('thêm câu lý do từ dữ liệu ưu tiên: kỳ thi nào gán mức Phải nắm', () => {
    const n = unscheduledNotice({
      ...base,
      highExams: [
        { title: 'Quy hoạch động', exams: ['HSG lớp 9', 'HSG THPT', 'VOI'] },
        { title: 'Đồ thị', exams: ['HSG lớp 9'] },
      ],
    });
    expect(n.lines[1]).toContain(
      ' Theo dữ liệu ưu tiên của từng chủ đề, “Quy hoạch động” ở mức Phải nắm với ' +
        'HSG lớp 9, HSG THPT và VOI; “Đồ thị” ở mức Phải nắm với HSG lớp 9.',
    );
    expect(unscheduledNotice(base).lines[1]).not.toContain('Theo dữ liệu');
  });

  it('vượt trần giờ thì khuyên thêm tuần; không tính giờ thì không nói giờ', () => {
    expect(unscheduledNotice({ ...base, needHours: null }).lines[2]).toBe(
      'Kể cả 40 giờ/tuần cũng chưa xếp đủ chúng; em cần thêm tuần học.',
    );
    expect(unscheduledNotice({ ...base, needHours: undefined }).lines).toHaveLength(2);
    expect(unscheduledNotice({ ...base, needHours: 6 }).lines).toHaveLength(2);
  });

  it('joinTitles nối tên và cắt bớt khi quá dài', () => {
    expect(joinTitles([])).toBe('');
    expect(joinTitles(['A'])).toBe('“A”');
    expect(joinTitles(['A', 'B', 'C'])).toBe('“A”, “B” và “C”');
    expect(joinTitles(['A', 'B', 'C', 'D'], 2)).toBe('“A”, “B” và 2 chủ đề khác');
  });
});

describe('weekReasons', () => {
  // c không thuộc kỳ thi, được kéo vào vì d cần nó.
  const pulled: ScheduleTopic = {
    subjectId: 's',
    topicId: 'c',
    hours: 2,
    prerequisites: [],
    subjectOrder: 0,
    order: 99,
  };
  const topics = [
    topic('a', 2, 'high'),
    topic('b', 2, 'high', ['a']),
    pulled,
    topic('d', 2, 'medium', ['c']),
  ];
  const opts = { title: (_s: string, t: string) => t, examLabel: 'HSG lớp 9' };

  it('mỗi tuần một dòng: tiên quyết của chủ đề nào, thuộc mức nào của kỳ thi', () => {
    const s = buildSchedule({ exam: 'hsg9', weeks: 5, hoursPerWeek: 2, known: [], topics });
    expect(s.weeks.map((w) => w.items.map((it) => it.topicId))).toEqual([
      ['a'],
      ['b'],
      ['c'],
      ['d'],
      [],
    ]);
    const why = weekReasons(s, opts);
    expect(why.get(1)).toBe(
      'Vì sao: “a” thuộc phần Phải nắm của kỳ thi HSG lớp 9, là tiên quyết của “b”.',
    );
    expect(why.get(2)).toBe('Vì sao: “b” thuộc phần Phải nắm của kỳ thi HSG lớp 9.');
    expect(why.get(3)).toBe('Vì sao: “c” là tiên quyết của “d”.');
    expect(why.get(4)).toBe('Vì sao: “d” thuộc phần Nên học của kỳ thi HSG lớp 9.');
    // Tuần trống không có dòng nào.
    expect(why.has(5)).toBe(false);
  });

  it('gom chủ đề cùng lý do trong một tuần, bỏ qua chủ đề cần đã bị bỏ', () => {
    const s = buildSchedule({ exam: 'hsg9', weeks: 1, hoursPerWeek: 4, known: [], topics });
    // Chỉ đủ giờ cho a và b; c, d bị bỏ nên không nhắc tới.
    expect(why(s)).toBe(
      'Vì sao: “a” thuộc phần Phải nắm của kỳ thi HSG lớp 9, là tiên quyết của “b”; ' +
        '“b” thuộc phần Phải nắm của kỳ thi HSG lớp 9.',
    );
    const t2 = [topic('x', 1, 'high'), topic('y', 1, 'high')];
    const s2 = buildSchedule({ exam: 'hsg9', weeks: 1, hoursPerWeek: 2, known: [], topics: t2 });
    expect(why(s2)).toBe('Vì sao: “x” và “y” thuộc phần Phải nắm của kỳ thi HSG lớp 9.');
  });

  const why = (s: ReturnType<typeof buildSchedule>) => weekReasons(s, opts).get(1);
});

describe('examUnlocks', () => {
  const ex = (id: string, prerequisites: string[]) => ({ id, title: id, prerequisites });

  it('bài làm được ở tuần học xong tiên quyết cuối cùng', () => {
    const topics = [
      topic('a', 2, 'high'),
      topic('b', 3, 'high', ['a']),
      topic('c', 4, 'low'),
      topic('k', 1, 'high'),
    ];
    const s = buildSchedule({ exam: 'hsg9', weeks: 3, hoursPerWeek: 2, known: ['s/k'], topics });
    // a ở tuần 1, b chia qua tuần 2 và 3, c bị bỏ.
    expect(s.dropped.map((d) => d.topicId)).toEqual(['c']);
    const r = examUnlocks(s, [
      ex('e1', ['k']),
      ex('e2', ['a']),
      ex('e3', ['a', 'b']),
      ex('e4', ['c']),
      ex('e5', ['khong-co']),
      ex('e6', []),
      ex('e7', ['s/b']),
    ]);
    expect(r.now.map((e) => e.id)).toEqual(['e1', 'e5', 'e6']);
    expect([...r.byWeek].map(([w, l]) => [w, l.map((e) => e.id)])).toEqual([
      [1, ['e2']],
      [3, ['e3', 'e7']],
    ]);
    expect(r.later.map((e) => e.id)).toEqual(['e4']);
  });

  it('chủ đề học dở bị cắt phần còn lại thì bài chưa làm được', () => {
    const s = buildSchedule({
      exam: 'hsg9',
      weeks: 2,
      hoursPerWeek: 2,
      known: [],
      topics: [topic('x', 4, 'high')],
    });
    expect(examUnlocks(s, [ex('e', ['x'])]).byWeek.get(2)?.map((e) => e.id)).toEqual(['e']);
    const slowed = slowDown(s, 2).schedule;
    expect(examUnlocks(slowed, [ex('e', ['x'])]).later.map((e) => e.id)).toEqual(['e']);
  });
});

describe('weekSummaries', () => {
  const opts = { title: (_s: string, t: string) => t, examLabel: 'HSG lớp 9' };

  it('mỗi tuần có chủ đề một dòng, không hai tuần liền nhau cùng một câu', () => {
    const topics = [
      topic('a', 2, 'high'),
      topic('b', 2, 'high', ['a']),
      topic('c', 2, 'high', ['b']),
      topic('d', 2, 'high', ['c']),
      topic('e', 2, 'medium'),
    ];
    const s = buildSchedule({ exam: 'hsg9', weeks: 6, hoursPerWeek: 2, known: [], topics });
    const brief = weekSummaries(s, opts);
    expect([...brief.keys()]).toEqual([1, 2, 3, 4, 5]);
    expect(brief.get(1)).toBe('Nền cho “b” ở tuần 2.');
    expect(brief.get(2)).toBe('Cần xong trước khi sang “c” (tuần 3).');
    expect(brief.get(3)).toBe('Chuẩn bị cho “d”, học ở tuần 4.');
    expect(brief.get(4)).toBe('Phần Phải nắm của kỳ thi HSG lớp 9.');
    expect(brief.get(5)).toBe('Gồm 1 chủ đề Nên học.');
    const lines = [...brief.values()];
    lines.slice(1).forEach((l, i) => expect(l).not.toBe(lines[i]));
  });

  it('tuần chỉ học tiếp phần sau của chủ đề dở thì nói học tiếp', () => {
    const s = buildSchedule({
      exam: 'hsg9',
      weeks: 2,
      hoursPerWeek: 2,
      known: [],
      topics: [topic('a', 4, 'high')],
    });
    expect(weekSummaries(s, opts).get(2)).toBe('Học tiếp “a”.');
  });
});
