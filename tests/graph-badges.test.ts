/**
 * Nhãn phụ cạnh đỉnh (`canvasLayout` của `GraphCanvas`): duyệt toàn bộ trace của
 * dữ liệu mẫu, ở mọi cỡ chữ nhãn phụ mà cảnh có thể nới tới (màn hẹp nới tới
 * BADGE_GROW_MAX lần), không cặp nhãn nào chồng nhau và không nhãn nào đè thân đỉnh.
 */
import { describe, expect, it } from 'vitest';
import segmentTreeLazy from '@/visualizer/algorithms/segment-tree-lazy';
import trie from '@/visualizer/algorithms/trie';
import { BADGE_GROW_MAX, canvasLayout } from '@/visualizer/components/GraphCanvas';
import { GRAPH } from '@/visualizer/constants';
import type { AlgorithmVisualization } from '@/visualizer/types';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const area = (a: Box, b: Box): number => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};

const hitsCircle = (b: Box, cx: number, cy: number, r: number): boolean => {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
  return Math.hypot(nx - cx, ny - cy) < r;
};

/** Cỡ chữ nhãn phụ từ mức gốc tới mức nới tối đa. */
const SIZES = Array.from({ length: 9 }, (_, i) => GRAPH.badgeFs * (1 + ((BADGE_GROW_MAX - 1) * i) / 8));

describe.each([
  ['segment-tree-lazy', segmentTreeLazy],
  ['trie', trie],
] as [string, AlgorithmVisualization][])('nhãn phụ của %s', (_, viz) => {
  const steps = viz.buildTrace();
  // Giống trình phát: độ dài nhãn dài nhất của mỗi đỉnh qua cả trace.
  const chars: Record<string, number> = {};
  for (const s of steps)
    for (const [id, b] of Object.entries(s.badges ?? {}))
      chars[id] = Math.max(chars[id] ?? 0, [...b].length);

  it('trace có nhãn phụ để kiểm', () => {
    expect(Object.keys(chars).length).toBeGreaterThan(3);
  });

  it.each(SIZES.map((s) => [s.toFixed(2), s]))('cỡ %s: không chồng nhau, không đè đỉnh', (_s, fs) => {
    const { badgeBoxes } = canvasLayout(viz.graph, chars, fs as number);
    const ids = [...badgeBoxes.keys()];
    expect(ids.sort()).toEqual(Object.keys(chars).sort());
    // Mỗi bước chỉ vẽ nhãn của các đỉnh có nhãn ở bước đó: kiểm từng bước.
    const bad: string[] = [];
    for (const [k, s] of steps.entries()) {
      const shown = Object.keys(s.badges ?? {});
      for (let i = 0; i < shown.length; i++)
        for (let j = i + 1; j < shown.length; j++) {
          const a = area(badgeBoxes.get(shown[i])!, badgeBoxes.get(shown[j])!);
          if (a > 0) bad.push(`bước ${k}: ${shown[i]}|${shown[j]} ${a.toFixed(2)}`);
        }
      for (const id of shown)
        for (const n of viz.graph.nodes)
          if (hitsCircle(badgeBoxes.get(id)!, n.x, n.y, GRAPH.nodeR))
            bad.push(`bước ${k}: nhãn ${id} đè đỉnh ${n.id}`);
    }
    expect(bad).toEqual([]);
  });
});
