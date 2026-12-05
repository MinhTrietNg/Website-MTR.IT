import { describe, expect, it } from 'vitest';
import { heroCounts } from '@/components/home/heroCounts';
import { getRoadmap, loadProblems } from '@/content';
import { subjects } from '@/content/subjects';
import homeSource from '@/pages/HomePage.tsx?raw';
import { hasVisualization } from '@/visualizer/registry';

describe('số liệu hero trang chủ', () => {
  it('đếm đúng từ lộ trình của các chuyên đề đang mở', () => {
    const c = heroCounts();
    expect(c.subjects).toBe(c.ids.length);
    expect(c.subjects).toBeGreaterThan(0);
    expect(c.ids.every((id) => subjects.some((s) => s.id === id))).toBe(true);
    const all = c.ids.flatMap((id) => getRoadmap(id).topics);
    expect(c.topics).toBe(all.length);
    expect(c.sims).toBe(all.filter((t) => hasVisualization(t.id)).length);
    expect(c.sims).toBeGreaterThan(0);
  });

  it('số bài tập nạp được cho mọi chuyên đề đang mở', async () => {
    const lists = await Promise.all(heroCounts().ids.map((id) => loadProblems(id)));
    expect(lists.reduce((n, l) => n + l.length, 0)).toBeGreaterThan(0);
  });

  it('hero không viết cứng con số nào', () => {
    const stats = /const stats = \[([\s\S]*?)\];/.exec(homeSource)?.[1] ?? '';
    expect(stats).not.toBe('');
    expect(stats).not.toMatch(/value:\s*['"\d]/);
    expect(homeSource).toMatch(/useMemo\(heroCounts/);
    // Chữ trong hero (từ đầu trang tới hết khối số liệu) không chứa số viết tay
    // ngoài "số 0" của câu giới thiệu.
    const hero = homeSource.slice(
      homeSource.indexOf('<section'),
      homeSource.indexOf('</dl>'),
    );
    const prose = hero.replace(/\{[^}]*\}/g, '').replace(/className="[^"]*"/g, '');
    expect(prose.replace('số 0', '')).not.toMatch(/>[^<]*\d[^<]*</);
  });
});
