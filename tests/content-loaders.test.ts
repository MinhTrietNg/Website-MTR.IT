import { describe, expect, it } from 'vitest';
import { hasHintsFile, indexHints, loadHints } from '@/content/hints';
import {
  examsOfTopic,
  hasTopicExtrasFile,
  indexTopicExtras,
  loadTopicExtras,
  topicHours,
  topicsForExam,
  type ExamTopicSource,
} from '@/content/topicExtras';
import type { ProblemHints, TopicExtra } from '@/content/practice-types';

const H1: ProblemHints = {
  problem: 'p1',
  recommended: true,
  tiers: [
    { kind: 'direction', text: 'Hướng đi.' },
    { kind: 'key-idea', text: 'Ý chính.' },
  ],
};

describe('indexHints', () => {
  it('lập chỉ mục theo id bài, giữ mục đầu khi trùng', () => {
    const dup = { ...H1, recommended: false };
    const map = indexHints({ hints: [H1, dup, { problem: 'p2', tiers: [] }] });
    expect([...map.keys()]).toEqual(['p1', 'p2']);
    expect(map.get('p1')).toBe(H1);
  });

  it('bỏ qua mục sai dạng và dữ liệu không đúng lược đồ', () => {
    expect(indexHints({ hints: [null, 1, { problem: 3, tiers: [] }] }).size).toBe(0);
    expect(indexHints(null).size).toBe(0);
    expect(indexHints({ hints: 'x' }).size).toBe(0);
  });
});

describe('loadHints', () => {
  it('chuyên đề không có tệp trả về Map rỗng, không lỗi', async () => {
    expect(hasHintsFile('khong-co')).toBe(false);
    const map = await loadHints('khong-co');
    expect(map.size).toBe(0);
    // Cache: gọi lại trả cùng kết quả.
    expect(await loadHints('khong-co')).toBe(map);
  });
});

const E1: TopicExtra = {
  topic: 'a',
  exams: [
    { exam: 'hsg9', priority: 'high' },
    { exam: 'voi', priority: 'low' },
  ],
};
const E2: TopicExtra = {
  topic: 'b',
  estimatedHours: 7,
  exams: [{ exam: 'hsg9', priority: 'medium' }],
};

describe('indexTopicExtras / examsOfTopic / topicHours', () => {
  it('lập chỉ mục theo id chủ đề, bỏ mục sai dạng', () => {
    const map = indexTopicExtras({ topics: [E1, E2, { topic: 'c' }, null] });
    expect([...map.keys()]).toEqual(['a', 'b']);
    expect(indexTopicExtras(undefined).size).toBe(0);
  });

  it('examsOfTopic trả kỳ thi của chủ đề, rỗng khi thiếu', () => {
    const map = indexTopicExtras({ topics: [E1] });
    expect(examsOfTopic(map, 'a').map((e) => e.exam)).toEqual(['hsg9', 'voi']);
    expect(examsOfTopic(map, 'zz')).toEqual([]);
  });

  it('giờ học lấy từ roadmap trừ khi extras ghi đè', () => {
    expect(topicHours({ estimatedHours: 3 })).toBe(3);
    expect(topicHours({ estimatedHours: 3 }, E1)).toBe(3);
    expect(topicHours({ estimatedHours: 3 }, E2)).toBe(7);
  });

  it('loadTopicExtras: thiếu tệp trả Map rỗng', async () => {
    expect(hasTopicExtrasFile('khong-co')).toBe(false);
    expect((await loadTopicExtras('khong-co')).size).toBe(0);
  });
});

describe('topicsForExam', () => {
  const sources: ExamTopicSource[] = [
    {
      subjectId: 's1',
      topics: [
        { id: 'a', estimatedHours: 2 },
        { id: 'b', estimatedHours: 4 },
        { id: 'c', estimatedHours: 1 },
      ],
      extras: indexTopicExtras({ topics: [E1, E2] }),
    },
    {
      subjectId: 's2',
      topics: [
        { id: 'x', estimatedHours: 5 },
        { id: 'y', estimatedHours: 6 },
      ],
      extras: indexTopicExtras({
        topics: [
          { topic: 'y', exams: [{ exam: 'hsg9', priority: 'high' }] },
          { topic: 'x', exams: [{ exam: 'hsg12', priority: 'high' }] },
          // Chủ đề không có trong roadmap: bỏ qua.
          { topic: 'ma', exams: [{ exam: 'hsg9', priority: 'high' }] },
        ],
      }),
    },
  ];

  it('gom trên mọi chuyên đề, sắp theo ưu tiên rồi thứ tự chuyên đề/học', () => {
    expect(topicsForExam('hsg9', sources)).toEqual([
      { subjectId: 's1', topicId: 'a', priority: 'high', estimatedHours: 2 },
      { subjectId: 's2', topicId: 'y', priority: 'high', estimatedHours: 6 },
      { subjectId: 's1', topicId: 'b', priority: 'medium', estimatedHours: 7 },
    ]);
  });

  it('chỉ lấy chủ đề có đúng kỳ thi; rỗng khi không có', () => {
    expect(topicsForExam('voi', sources).map((e) => e.topicId)).toEqual(['a']);
    expect(topicsForExam('hsg12', sources).map((e) => e.topicId)).toEqual(['x']);
    expect(topicsForExam('hsg9', [])).toEqual([]);
  });
});
