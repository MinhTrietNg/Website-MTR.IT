import { describe, expect, it } from 'vitest';
import type { PlaybookPattern } from '@/content/practice-types';

const files = import.meta.glob<PlaybookPattern>('../src/content/playbook/*.json', {
  import: 'default',
  eager: true,
});
const roadmaps = import.meta.glob<{ topics: { id: string }[] }>(
  '../src/content/*/roadmap.json',
  { import: 'default', eager: true },
);

const entries = Object.entries(files).map(([file, pattern]) => ({
  fileId: file.replace(/^.*\//, '').replace(/\.json$/, ''),
  pattern,
}));

function topicIds(subject: string): Set<string> {
  const roadmap = roadmaps[`../src/content/${subject}/roadmap.json`];
  return new Set((roadmap?.topics ?? []).map((t) => t.id));
}

function nonEmpty(s: unknown): boolean {
  return typeof s === 'string' && s.trim().length > 0;
}

describe('sổ tay ăn điểm', () => {
  it('có ít nhất một mẫu', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it('id trùng tên file và không trùng nhau', () => {
    for (const { fileId, pattern } of entries) {
      expect(pattern.id, fileId).toBe(fileId);
    }
    const ids = entries.map((e) => e.pattern.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('title và summary không rỗng', () => {
    for (const { fileId, pattern } of entries) {
      expect(nonEmpty(pattern.title), `${fileId}: title`).toBe(true);
      expect(nonEmpty(pattern.summary), `${fileId}: summary`).toBe(true);
    }
  });

  it('signals có 2 đến 4 ý, idea có 2 đến 5 đoạn, đều không rỗng', () => {
    for (const { fileId, pattern } of entries) {
      expect(pattern.signals.length, `${fileId}: signals`).toBeGreaterThanOrEqual(2);
      expect(pattern.signals.length, `${fileId}: signals`).toBeLessThanOrEqual(4);
      expect(pattern.signals.every(nonEmpty), `${fileId}: signals rỗng`).toBe(true);
      expect(pattern.idea.length, `${fileId}: idea`).toBeGreaterThanOrEqual(2);
      expect(pattern.idea.length, `${fileId}: idea`).toBeLessThanOrEqual(5);
      expect(pattern.idea.every(nonEmpty), `${fileId}: idea rỗng`).toBe(true);
    }
  });

  it('có ít nhất một ví dụ đầy đủ, code có int main', () => {
    for (const { fileId, pattern } of entries) {
      expect(pattern.examples.length, `${fileId}: examples`).toBeGreaterThanOrEqual(1);
      pattern.examples.forEach((ex, i) => {
        const where = `${fileId}: ví dụ ${i + 1}`;
        expect(nonEmpty(ex.statement), `${where}: statement`).toBe(true);
        expect(nonEmpty(ex.walkthrough), `${where}: walkthrough`).toBe(true);
        expect(nonEmpty(ex.complexity), `${where}: complexity`).toBe(true);
        expect(ex.code.includes('int main'), `${where}: code`).toBe(true);
      });
    }
  });

  it('pitfalls có 2 đến 4 ý không rỗng', () => {
    for (const { fileId, pattern } of entries) {
      expect(pattern.pitfalls.length, `${fileId}: pitfalls`).toBeGreaterThanOrEqual(2);
      expect(pattern.pitfalls.length, `${fileId}: pitfalls`).toBeLessThanOrEqual(4);
      expect(pattern.pitfalls.every(nonEmpty), `${fileId}: pitfalls rỗng`).toBe(true);
    }
  });

  it('topics có ít nhất một liên kết và mọi liên kết tồn tại trong roadmap', () => {
    for (const { fileId, pattern } of entries) {
      expect(pattern.topics.length, `${fileId}: topics`).toBeGreaterThanOrEqual(1);
      for (const t of pattern.topics) {
        expect(
          topicIds(t.subject).has(t.topic),
          `${fileId}: ${t.subject}/${t.topic}`,
        ).toBe(true);
      }
    }
  });
});
