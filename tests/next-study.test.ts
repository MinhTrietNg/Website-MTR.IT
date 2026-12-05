import { describe, expect, it } from 'vitest';
import { pickNextStudy } from '../src/components/layout/nextStudy';
import { getOrderedTopics } from '../src/content';
import type { LastVisit } from '../src/lib/progress';

// Nút "Học tiếp" ở header và ở đầu trang "Lộ trình" dùng chung `pickNextStudy`:
// không trỏ về chủ đề đã đánh dấu học, cũng không trỏ về trang đang mở.

const S = 'cpp-basics';
const order = getOrderedTopics(S).map((t) => t.id);
const visit = (topicId: string) => ({ subjectId: S, topicId }) as LastVisit;
/** Chỉ các chủ đề trong `open` là chưa học; mọi chủ đề khác coi như đã học. */
const doneExcept =
  (...open: string[]) =>
  (s: string, t: string) =>
    !(s === S && open.includes(t));

describe('pickNextStudy', () => {
  it('có đủ chủ đề để thử', () => {
    expect(order.length).toBeGreaterThanOrEqual(6);
  });

  it('bỏ qua bài học gần nhất khi bài đó đã đánh dấu học', () => {
    const r = pickNextStudy({
      last: visit(order[1]),
      isDone: doneExcept(order[2], order[4]),
    });
    expect(r).toEqual({
      href: `/hoc/${S}/${order[2]}`,
      title: getOrderedTopics(S)[2].title,
      kind: 'resume',
    });
  });

  it('không trỏ về chủ đề đang mở', () => {
    const r = pickNextStudy({
      last: visit(order[3]),
      isDone: doneExcept(order[3], order[5]),
      current: { subjectId: S, topicId: order[3] },
    });
    expect(r?.href).toBe(`/hoc/${S}/${order[5]}`);
  });

  it('mở lại bài gần nhất khi bài đó chưa học và không phải trang đang mở', () => {
    const r = pickNextStudy({
      last: visit(order[3]),
      isDone: doneExcept(order[3]),
    });
    expect(r?.kind).toBe('resume');
    expect(r?.href).toContain(`/hoc/${S}/${order[3]}`);
  });

  it('theo lộ trình: bỏ qua chủ đề đã biết và đã đánh dấu học, header và lịch cùng đích', () => {
    const profile = { exam: 'voi' as const, known: [`${S}/${order[2]}`] };
    const isDone = doneExcept(order[2], order[4]);
    const fromPath = pickNextStudy({ last: null, isDone, profile });
    const fromHeader = pickNextStudy({
      last: visit(order[0]),
      isDone,
      profile,
    });
    expect(fromPath?.href).toBe(`/hoc/${S}/${order[4]}`);
    expect(fromPath?.kind).toBe('start');
    expect(fromHeader?.href).toBe(fromPath?.href);
    expect(fromHeader?.kind).toBe('resume');
  });
});
