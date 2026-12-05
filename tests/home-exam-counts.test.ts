import { describe, expect, it } from 'vitest';
import { EXAMS } from '@/components/home/ExamPaths';
import examPathsSource from '@/components/home/ExamPaths.tsx?raw';
import { getRoadmap } from '@/content';
import { loadTopicsForExam } from '@/content/topicExtras';
import examPageSource from '@/pages/ExamPage.tsx?raw';

const SHARED_IMPORT =
  /import\s*\{[^}]*\buseTopicsForExam\b[^}]*\}\s*from\s*'@\/content\/topicExtras'/;

describe('số chủ đề theo kỳ thi: trang chủ và trang /ky-thi/:examId', () => {
  it('hai nơi cùng lấy danh sách từ useTopicsForExam', () => {
    for (const [name, code] of [
      ['ExamPaths', examPathsSource],
      ['ExamPage', examPageSource],
    ]) {
      expect(code, name).toMatch(SHARED_IMPORT);
      expect(code, name).toMatch(/useTopicsForExam\(/);
      expect(code, name).toMatch(/\{topics\.length\}/);
    }
  });

  it('khối trên trang chủ không đếm lại theo chuyên đề', () => {
    expect(examPathsSource).toMatch(/\{topics\.length\} chủ đề\./);
    expect(examPathsSource).not.toMatch(/getRoadmap|getOrderedTopics|subjects/);
  });

  it('danh sách mỗi kỳ thi khác rỗng, gồm chủ đề có thật và không trùng', async () => {
    const counts = await Promise.all(EXAMS.map((e) => loadTopicsForExam(e.id)));
    for (const [i, list] of counts.entries()) {
      expect(list.length, EXAMS[i].id).toBeGreaterThan(0);
      // Mỗi mục là một chủ đề có thật trong lộ trình của chuyên đề.
      for (const t of list) {
        expect(getRoadmap(t.subjectId).topics.some((m) => m.id === t.topicId)).toBe(true);
      }
    }
    // Không trùng lặp chủ đề trong cùng một kỳ thi.
    for (const list of counts) {
      const keys = new Set(list.map((t) => `${t.subjectId}/${t.topicId}`));
      expect(keys.size).toBe(list.length);
    }
  });
});
