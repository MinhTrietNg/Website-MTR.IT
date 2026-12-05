import { describe, expect, it } from 'vitest';
import type { ExamProblem, ExamSubtask } from '@/content/practice-types';
import {
  examHref,
  examsUsingPattern,
  patternHref,
  patternLabels,
  playbookIdsIn,
  subtaskNumber,
} from '@/lib/patternLinks';

const known = new Set(['n-vua-binh-phuong', 'viet-trau-doi-chieu']);
const isPattern = (id: string): boolean => known.has(id);

const st = (id: string, points: number, patterns: string[]): ExamSubtask =>
  ({ id, points, patterns }) as unknown as ExamSubtask;

const exam = (id: string, subtasks: ExamSubtask[]): ExamProblem =>
  ({
    id,
    title: `Bài ${id}`,
    contest: { kind: 'hsg12', year: 2025, region: 'Huế' },
    subtasks,
  }) as unknown as ExamProblem;

describe('patternLabels', () => {
  it('dẫn link id Sổ tay và hiện tên mẫu', () => {
    const titles = new Map([['n-vua-binh-phuong', 'n vừa: bình phương']]);
    expect(patternLabels(['n-vua-binh-phuong'], isPattern, titles)).toEqual([
      {
        label: 'n-vua-binh-phuong',
        text: 'n vừa: bình phương',
        href: '/so-tay/n-vua-binh-phuong',
      },
    ]);
  });

  it('nhãn tự do và id không có trong Sổ tay thành nhãn thường', () => {
    const out = patternLabels(['trâu', 'khong-co-mau-nay'], isPattern, new Map());
    expect(out).toEqual([
      { label: 'trâu', text: 'trâu', href: null },
      { label: 'khong-co-mau-nay', text: 'khong-co-mau-nay', href: null },
    ]);
  });

  it('id có thật nhưng tên chưa nạp xong thì tạm hiện id, vẫn có link', () => {
    const [l] = patternLabels(['viet-trau-doi-chieu'], isPattern, new Map());
    expect(l.text).toBe('viet-trau-doi-chieu');
    expect(l.href).toBe('/so-tay/viet-trau-doi-chieu');
  });

  it('bỏ nhãn rỗng, nhãn lặp và khoảng trắng thừa, giữ thứ tự', () => {
    const out = patternLabels(['QHĐ', ' ', ' QHĐ ', 'BIT'], isPattern, new Map());
    expect(out.map((l) => l.label)).toEqual(['QHĐ', 'BIT']);
  });
});

describe('playbookIdsIn', () => {
  it('chỉ lấy id có trong Sổ tay, không lặp', () => {
    const subtasks = [
      st('st1', 20, ['trâu', 'viet-trau-doi-chieu']),
      st('st2', 30, ['n-vua-binh-phuong', 'viet-trau-doi-chieu', 'sai-id']),
    ];
    expect(playbookIdsIn(subtasks, isPattern)).toEqual([
      'viet-trau-doi-chieu',
      'n-vua-binh-phuong',
    ]);
  });
});

describe('examsUsingPattern', () => {
  const exams = [
    exam('a', [st('st1', 20, ['trâu']), st('st2', 40, ['n-vua-binh-phuong'])]),
    exam('b', [st('st1', 100, ['QHĐ'])]),
    null,
    exam('c', [
      st('st1', 10, ['n-vua-binh-phuong']),
      st('st3', 30, ['BIT', 'n-vua-binh-phuong']),
    ]),
  ];

  it('liệt kê bài và subtask, bỏ bài không dùng mẫu và bài nạp lỗi', () => {
    const out = examsUsingPattern('n-vua-binh-phuong', exams);
    expect(out.map((u) => u.examId)).toEqual(['a', 'c']);
    expect(out[0]).toMatchObject({ title: 'Bài a', href: '/de-thi/a' });
    expect(out[0].subtasks).toEqual([{ id: 'st2', no: '2', points: 40 }]);
    expect(out[1].subtasks.map((s) => s.no)).toEqual(['1', '3']);
  });

  it('mẫu không bài nào dùng hoặc id rỗng cho mảng rỗng', () => {
    expect(examsUsingPattern('viet-trau-doi-chieu', exams)).toEqual([]);
    expect(examsUsingPattern('', exams)).toEqual([]);
    expect(examsUsingPattern('khong-co-mau-nay', [])).toEqual([]);
  });
});

describe('đường dẫn', () => {
  it('tạo đúng URL và số subtask', () => {
    expect(patternHref('x')).toBe('/so-tay/x');
    expect(examHref('y')).toBe('/de-thi/y');
    expect(subtaskNumber('st4')).toBe('4');
  });
});

describe('dữ liệu thật', () => {
  const exams = Object.values(
    import.meta.glob<ExamProblem>('../src/content/exams/*.json', {
      import: 'default',
      eager: true,
    }),
  );
  const playbook = new Set(
    Object.keys(import.meta.glob('../src/content/playbook/*.json')).map((p) =>
      p.replace(/^.*\//, '').replace(/\.json$/, ''),
    ),
  );

  it('mọi nhãn có dạng id (chữ thường nối gạch ngang) đều có trong Sổ tay', () => {
    // Id gõ sai vẫn hiện được (nhãn thường), nhưng mất link: bắt ở đây.
    const slug = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
    const missing = exams.flatMap((e) =>
      e.subtasks.flatMap((s) =>
        s.patterns
          .filter((p) => slug.test(p.trim()) && !playbook.has(p.trim()))
          .map((p) => `${e.id}/${s.id}: ${p}`),
      ),
    );
    expect(missing).toEqual([]);
  });

  it('mỗi id Sổ tay dùng trong kho đề đều tra ngược ra ít nhất một bài', () => {
    const used = new Set(
      exams.flatMap((e) => playbookIdsIn(e.subtasks, (id) => playbook.has(id))),
    );
    expect(used.size).toBeGreaterThan(0);
    for (const id of used) {
      expect(examsUsingPattern(id, exams).length).toBeGreaterThan(0);
    }
  });
});
