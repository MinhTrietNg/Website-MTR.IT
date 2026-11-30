import { describe, expect, it } from 'vitest';
import type { QuizQuestion } from '@/content/practice-types';

/** Một câu của bài chẩn đoán: câu hỏi cuối bài cộng ba trường định vị. */
interface DiagnosticQuestion extends QuizQuestion {
  id: string;
  subject: string;
  topic: string;
  level: number;
}

interface DiagnosticFile {
  version: number;
  questions: DiagnosticQuestion[];
}

const files = import.meta.glob<DiagnosticFile>('../src/content/diagnostic.json', {
  import: 'default',
  eager: true,
});
const roadmaps = import.meta.glob<{ topics: { id: string }[] }>(
  '../src/content/*/roadmap.json',
  { import: 'default', eager: true },
);

const file = files['../src/content/diagnostic.json'];
const questions = file.questions;

function topicIds(subject: string): Set<string> {
  const roadmap = roadmaps[`../src/content/${subject}/roadmap.json`];
  return new Set((roadmap?.topics ?? []).map((t) => t.id));
}

describe('bài chẩn đoán 10 câu', () => {
  it('có version và đúng 10 câu', () => {
    expect(file.version).toBe(1);
    expect(questions).toHaveLength(10);
  });

  it('id không trùng', () => {
    const ids = questions.map((q) => q.id);
    expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('mỗi câu có đề, 4 lựa chọn khác nhau và chỉ số đáp án hợp lệ', () => {
    for (const q of questions) {
      expect(q.prompt.trim().length, q.id).toBeGreaterThan(0);
      expect(q.choices, q.id).toHaveLength(4);
      expect(new Set(q.choices).size, q.id).toBe(4);
      expect(q.choices.every((c) => c.trim().length > 0), q.id).toBe(true);
      expect(Number.isInteger(q.answer), q.id).toBe(true);
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0);
      expect(q.answer, q.id).toBeLessThan(4);
    }
  });

  it('mỗi câu có giải thích', () => {
    for (const q of questions) {
      expect(q.explain.trim().length, q.id).toBeGreaterThan(20);
    }
  });

  it('level nằm trong 1..5 và không giảm dần theo thứ tự câu', () => {
    for (const q of questions) {
      expect(Number.isInteger(q.level), q.id).toBe(true);
      expect(q.level, q.id).toBeGreaterThanOrEqual(1);
      expect(q.level, q.id).toBeLessThanOrEqual(5);
    }
    for (let i = 1; i < questions.length; i++) {
      expect(questions[i].level, questions[i].id).toBeGreaterThanOrEqual(
        questions[i - 1].level,
      );
    }
  });

  it('subject và topic tồn tại trong roadmap.json tương ứng', () => {
    for (const q of questions) {
      expect(topicIds(q.subject).has(q.topic), `${q.id}: ${q.subject}/${q.topic}`).toBe(
        true,
      );
    }
  });

  it('phân bố mức: 3 câu mức 1-2, 3 câu mức 3, 2 câu mức 4, 2 câu mức 5', () => {
    const count = (pred: (l: number) => boolean) =>
      questions.filter((q) => pred(q.level)).length;
    expect(count((l) => l <= 2)).toBe(3);
    expect(count((l) => l === 3)).toBe(3);
    expect(count((l) => l === 4)).toBe(2);
    expect(count((l) => l === 5)).toBe(2);
  });
});
