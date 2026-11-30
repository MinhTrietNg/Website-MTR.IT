import { describe, expect, it } from 'vitest';
import type { QuizQuestion } from '@/content/practice-types';
import {
  backupFileName,
  buildManualMistake,
  describeImport,
  filterMistakes,
  legacyTopicsToAdd,
  mistakeSubject,
  summarizeProgress,
  summarizeQuiz,
  toMistakeItems,
  type MistakeItem,
} from '@/lib/progressSummary';
import {
  quizMistakeId,
  quizMistakeNote,
  recordQuizMistake,
  type MistakeStoreLike,
} from '@/lib/quiz';
import {
  LocalStore,
  MISTAKE_NOTE_MAX,
  MemoryStorage,
  exportBackup,
  importBackup,
  type MistakeEntry,
  type QuizResult,
} from '@/lib/store';

function newStore(clientId = 'c1', start = 1000): LocalStore {
  let t = start;
  return new LocalStore({ storage: new MemoryStorage(), clientId, now: () => t++ });
}

describe('summarizeProgress', () => {
  const subjects = [
    { id: 'dp', title: 'QHĐ', topicIds: ['a', 'b', 'c', 'd'] },
    { id: 'empty', title: 'Rỗng', topicIds: [] },
    { id: 'graph', title: 'Đồ thị', topicIds: ['x', 'y', 'z'] },
  ];
  const done: Record<string, Set<string>> = {
    dp: new Set(['a', 'b', 'cu-da-xoa']),
    graph: new Set(['x', 'y', 'z']),
  };
  const doneOf = (id: string) => done[id] ?? new Set<string>();

  it('đếm theo chuyên đề, bỏ chuyên đề rỗng và chủ đề không còn', () => {
    const p = summarizeProgress(subjects, doneOf);
    expect(p.rows.map((r) => [r.subjectId, r.done, r.total, r.percent])).toEqual([
      ['dp', 2, 4, 50],
      ['graph', 3, 3, 100],
    ]);
    expect(p).toMatchObject({ done: 5, total: 7, percent: 71 });
  });

  it('chưa học gì thì 0%', () => {
    const p = summarizeProgress(subjects, () => new Set());
    expect(p).toMatchObject({ done: 0, total: 7, percent: 0 });
    expect(summarizeProgress([], doneOf)).toMatchObject({ total: 0, percent: 0 });
  });
});

describe('summarizeQuiz', () => {
  const r = (topicId: string, correct: number, total: number, at = 0): QuizResult => ({
    subjectId: 'dp',
    topicId,
    correct,
    total,
    attempts: 1,
    lastAttemptAt: at,
  });
  const titles: Record<string, string> = { a: 'A', b: 'B', c: 'C', d: 'D' };
  const titleOf = (_s: string, t: string) => titles[t];

  it('trung bình tỉ lệ đúng và danh sách điểm thấp, thấp nhất trước', () => {
    const q = summarizeQuiz(
      [r('a', 5, 5), r('b', 1, 4, 20), r('c', 2, 4, 10), r('d', 2, 4, 5), r('mat', 0, 5)],
      titleOf,
    );
    expect(q.attempted).toBe(4);
    // (1 + 0.25 + 0.5 + 0.5) / 4 = 56,25%
    expect(q.averagePercent).toBe(56);
    expect(q.weak.map((w) => w.topicId)).toEqual(['b', 'd', 'c']);
    expect(q.weak[0]).toMatchObject({ title: 'B', percent: 25 });
  });

  it('chưa làm thì trung bình là null; bỏ bản có tổng 0', () => {
    expect(summarizeQuiz([], titleOf)).toEqual({ attempted: 0, averagePercent: null, weak: [] });
    expect(summarizeQuiz([r('a', 0, 0)], titleOf).attempted).toBe(0);
  });

  it('đúng ngưỡng 70% không bị xem là điểm thấp', () => {
    expect(summarizeQuiz([r('a', 7, 10)], titleOf).weak).toEqual([]);
  });
});

describe('lọc sổ lỗi', () => {
  const entry = (kind: MistakeEntry['kind'], createdAt: number, topicId?: string) => ({
    kind,
    note: 'n',
    source: 'manual' as const,
    createdAt,
    ...(topicId ? { topicId } : {}),
  });
  const items: MistakeItem[] = [
    { id: 'm1', entry: entry('overflow', 1, 'a'), updatedAt: 10, subjectId: 'dp' },
    { id: 'm2', entry: entry('edge-case', 2, 'x'), updatedAt: 30, subjectId: 'graph' },
    { id: 'm3', entry: entry('overflow', 3), updatedAt: 20 },
    { id: 'm4', entry: entry('overflow', 5, 'b'), updatedAt: 20, subjectId: 'dp' },
  ];

  it('không lọc: mới nhất trước, hòa thì theo thời điểm tạo', () => {
    const out = filterMistakes(items, { kind: 'all', subject: 'all' });
    expect(out.map((m) => m.id)).toEqual(['m2', 'm4', 'm3', 'm1']);
  });

  it('lọc theo loại và theo chuyên đề', () => {
    expect(filterMistakes(items, { kind: 'overflow', subject: 'all' }).map((m) => m.id))
      .toEqual(['m4', 'm3', 'm1']);
    expect(filterMistakes(items, { kind: 'overflow', subject: 'dp' }).map((m) => m.id))
      .toEqual(['m4', 'm1']);
    expect(filterMistakes(items, { kind: 'all', subject: 'none' }).map((m) => m.id))
      .toEqual(['m3']);
    expect(filterMistakes(items, { kind: 'misread', subject: 'all' })).toEqual([]);
  });

  it('không đổi mảng đầu vào', () => {
    const copy = items.map((m) => m.id);
    filterMistakes(items, { kind: 'all', subject: 'all' });
    expect(items.map((m) => m.id)).toEqual(copy);
  });

  it('suy chuyên đề từ chủ đề, hoặc từ id mục câu hỏi', () => {
    const lookup = (t: string) => (t === 'a' ? 'dp' : undefined);
    expect(mistakeSubject('m', entry('other', 0, 'a'), lookup)).toBe('dp');
    expect(mistakeSubject('quiz:graph/bfs:abc', entry('other', 0, 'bfs'), lookup)).toBe(
      'graph',
    );
    expect(mistakeSubject('m', entry('other', 0), lookup)).toBeUndefined();
  });
});

describe('mục tự ghi', () => {
  const exists = (t: string) => t === 'a';

  it('dựng mục hợp lệ, cắt khoảng trắng hai đầu', () => {
    const r = buildManualMistake({ kind: 'overflow', topicId: 'a', note: '  tràn int  ' }, 7, exists);
    expect(r.error).toBeNull();
    expect(r.entry).toEqual({
      kind: 'overflow',
      note: 'tràn int',
      source: 'manual',
      createdAt: 7,
      topicId: 'a',
    });
  });

  it('chủ đề tùy chọn', () => {
    const r = buildManualMistake({ kind: 'other', topicId: '', note: 'x' }, 1, exists);
    expect(r.entry).not.toBeNull();
    expect(r.entry && 'topicId' in r.entry).toBe(false);
  });

  it('báo lỗi dễ hiểu', () => {
    const b = (kind: string, topicId: string, note: string) =>
      buildManualMistake({ kind, topicId, note }, 1, exists).error;
    expect(b('khong-co', '', 'x')).toBe('Hãy chọn loại lỗi.');
    expect(b('other', '', '   ')).toBe('Hãy viết ghi chú.');
    expect(b('other', '', 'x'.repeat(MISTAKE_NOTE_MAX + 1))).toMatch(/2000/);
    expect(b('other', 'mat', 'x')).toBe('Chủ đề không còn tồn tại.');
    expect(b('other', '', 'x'.repeat(MISTAKE_NOTE_MAX))).toBeNull();
  });
});

describe('tự ghi sổ lỗi từ câu hỏi cuối bài', () => {
  const q: QuizQuestion = {
    prompt: '**Độ phức tạp** của `sort` là?',
    choices: ['$O(n)$', '$O(n \\log n)$'],
    answer: 1,
    explain: '',
  };
  const info = { subjectId: 'algo-basics', topicId: 'sorting', question: q };

  it('ghi chú mặc định có đề rút gọn và đáp án đúng, trong giới hạn', () => {
    const note = quizMistakeNote(q);
    expect(note).toContain('Câu hỏi: Độ phức tạp của `sort` là?');
    expect(note).toContain('Đáp án đúng: $O(n \\log n)$');
    const long = quizMistakeNote({ ...q, prompt: 'x'.repeat(5000) });
    expect(long.length).toBeLessThanOrEqual(MISTAKE_NOTE_MAX);
    expect(long).toContain('…');
  });

  it('id cố định theo đề, khác nhau giữa các câu', () => {
    const a = quizMistakeId('dp', 't', 'đề 1');
    expect(quizMistakeId('dp', 't', 'đề 1')).toBe(a);
    expect(quizMistakeId('dp', 't', 'đề 2')).not.toBe(a);
    expect(a.startsWith('quiz:dp/t:')).toBe(true);
  });

  it('sai nhiều lần cùng một câu chỉ có một mục', () => {
    const store = newStore();
    const id1 = recordQuizMistake(store, info, 100);
    const id2 = recordQuizMistake(store, info, 200);
    expect(id1).not.toBeNull();
    expect(id2).toBe(id1);
    const list = store.list('mistakes');
    expect(list).toHaveLength(1);
    expect(list[0].data).toMatchObject({
      source: 'quiz',
      topicId: 'sorting',
      kind: 'other',
      createdAt: 100,
    });
    expect(list[0].data.problemKey).toBe(id1);
  });

  it('cập nhật giữ ghi chú và loại lỗi người học đã sửa, đưa mục lên đầu', () => {
    const store = newStore();
    const id = recordQuizMistake(store, info, 100) as string;
    store.put('mistakes', id, { ...store.get('mistakes', id)!, note: 'của em', kind: 'misread' });
    store.create('mistakes', { kind: 'other', note: 'khác', source: 'manual', createdAt: 150 });
    const before = store.list('mistakes').find((r) => r.id === id)!.updatedAt;
    recordQuizMistake(store, info, 300);
    const after = store.list('mistakes');
    expect(after).toHaveLength(2);
    const rec = after.find((r) => r.id === id)!;
    expect(rec.data).toMatchObject({ note: 'của em', kind: 'misread', createdAt: 100 });
    expect(rec.updatedAt).toBeGreaterThan(before);
    const items = toMistakeItems(after, () => undefined);
    expect(filterMistakes(items, { kind: 'all', subject: 'all' })[0].id).toBe(id);
  });

  it('câu khác tạo mục khác; mục đã xóa được tạo lại', () => {
    const store = newStore();
    const id = recordQuizMistake(store, info, 1) as string;
    recordQuizMistake(store, { ...info, question: { ...q, prompt: 'Câu khác?' } }, 2);
    expect(store.list('mistakes')).toHaveLength(2);
    store.remove('mistakes', id);
    expect(store.list('mistakes')).toHaveLength(1);
    recordQuizMistake(store, info, 3);
    expect(store.get('mistakes', id)).toMatchObject({ createdAt: 3 });
  });

  it('kho lỗi hoặc không có kho: không ném, trả null', () => {
    const broken: MistakeStoreLike = {
      get: () => {
        throw new Error('đọc lỗi');
      },
      put: () => {
        throw new Error('ghi lỗi');
      },
    };
    expect(recordQuizMistake(broken, info, 1)).toBeNull();
    expect(recordQuizMistake(null, info, 1)).toBeNull();
  });
});

describe('sao lưu', () => {
  it('tên tệp theo ngày', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('mtr-it-sao-luu-2026-01-05.json');
  });

  it('xóa mềm có hoàn tác và lan qua bản sao lưu', () => {
    const a = newStore('a', 1000);
    const rec = a.create('mistakes', {
      kind: 'overflow',
      note: 'n',
      source: 'manual',
      createdAt: 1,
    });
    const b = newStore('b', 5000);
    importBackup(b, JSON.stringify(exportBackup(a)));
    expect(b.list('mistakes')).toHaveLength(1);
    a.remove('mistakes', rec.id);
    importBackup(b, exportBackup(a));
    expect(b.list('mistakes')).toHaveLength(0);
    // Hoàn tác: ghi lại cùng id
    a.put('mistakes', rec.id, rec.data);
    expect(a.list('mistakes')).toHaveLength(1);
  });

  it('câu báo kết quả khôi phục', () => {
    const store = newStore('a');
    store.create('mistakes', { kind: 'other', note: 'n', source: 'manual', createdAt: 1 });
    const fresh = newStore('b');
    const report = importBackup(fresh, exportBackup(store));
    expect(describeImport(report, 2)).toBe(
      'Đã nhập 1 bản ghi mới, cập nhật 0 bản ghi, đánh dấu thêm 2 chủ đề đã học.',
    );
    const again = importBackup(fresh, exportBackup(store));
    expect(describeImport(again, 0)).toMatch(/^Không có gì mới/);
    expect(describeImport({ ...again, rejected: 3 }, 0)).toMatch(/Bỏ qua 3 bản ghi hỏng\.$/);
  });

  it('hợp nhất chủ đề đã học: chỉ thêm cái chưa có và còn tồn tại', () => {
    const have: Record<string, Set<string>> = { dp: new Set(['a']) };
    const out = legacyTopicsToAdd(
      { dp: ['a', 'b', 'mat'], graph: ['x'] },
      (s) => have[s] ?? new Set(),
      (_s, t) => t !== 'mat',
    );
    expect(out).toEqual([
      { subjectId: 'dp', topicId: 'b' },
      { subjectId: 'graph', topicId: 'x' },
    ]);
  });
});
