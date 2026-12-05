import { describe, expect, it, vi } from 'vitest';

// Phần mở rộng sao chép công thức cần `document`; test chạy trong Node nên bỏ qua.
vi.mock('katex/contrib/copy-tex', () => ({}));
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProblemCard } from '@/components/topic/ProblemList';
import { indexHints } from '@/content/hints';
import type { Problem } from '@/content/types';
import problemsDoc from '@/content/graph/problems.json';
import hintsDoc from '@/content/graph/hints.json';

// Thẻ bài tập: có gợi ý ba tầng thì không được hiện `hintVi` cũ cạnh bậc thang,
// vì `hintVi` thường nói thẳng thuật toán (lộ đáp án).
const problems = (problemsDoc as unknown as { problems: Problem[] }).problems;
const hints = indexHints(hintsDoc);

function render(p: Problem, ready = true): string {
  return renderToStaticMarkup(
    createElement('ul', null, createElement(ProblemCard, { p, hints: hints.get(p.id), ready })),
  );
}

describe('ProblemCard hints', () => {
  it('hides the legacy hint when three-tier hints exist (cses-1671)', () => {
    const p = problems.find((x) => x.id === 'cses-1671');
    expect(p?.hintVi).toContain('Dijkstra');
    expect(hints.get('cses-1671')?.tiers.length).toBeGreaterThan(0);
    const html = render(p!);
    expect(html).toContain('topic-problem__tiers');
    expect(html).not.toContain('Dijkstra với');
    expect(html).not.toContain('Xem gợi ý');
  });

  it('never shows hintVi next to tiers for any problem with tiers', () => {
    const withTiers = problems.filter((p) => p.hintVi && (hints.get(p.id)?.tiers.length ?? 0) > 0);
    expect(withTiers.length).toBeGreaterThan(0);
    for (const p of withTiers) expect(render(p)).not.toContain('Xem gợi ý');
  });

  it('keeps the legacy hint for problems without tiers', () => {
    const p: Problem = { ...problems.find((x) => x.id === 'cses-1671')!, id: 'no-tiers-x' };
    const html = render(p);
    expect(html).toContain('Xem gợi ý');
    expect(html).toContain('Dijkstra với');
    expect(html).not.toContain('topic-problem__tiers');
  });

  it('shows no hint until the hint file has loaded', () => {
    const p = problems.find((x) => x.id === 'cses-1671')!;
    const html = render(p, false);
    expect(html).not.toContain('Xem gợi ý');
    expect(html).not.toContain('topic-problem__tiers');
  });
});
