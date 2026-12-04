/**
 * Kiểm hàm bố cục tự động của cảnh đồ thị (`algorithms-shared/layout.ts`):
 * tất định, không chồng đỉnh, không cạnh nào đi xuyên qua một đỉnh khác, và
 * từng biến thể (vòng, tầng, cây) giữ đúng tính chất riêng của nó.
 */
import { describe, expect, it } from 'vitest';
import {
  LAYOUT,
  graphFromEdges,
  layoutGraph,
  layoutNodes,
  layoutQuality,
  type LayoutLink,
} from '@/visualizer/algorithms-shared/layout';

/** Bộ sinh số giả ngẫu nhiên có seed (mulberry32). */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const idsOf = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));

/** Đồ thị đơn ngẫu nhiên n đỉnh, m cạnh (không khuyên, không cạnh lặp). */
function randomLinks(n: number, m: number, rand: () => number, acyclic = false): LayoutLink[] {
  const all: LayoutLink[] = [];
  for (let u = 1; u <= n; u++) {
    for (let v = u + 1; v <= n; v++) {
      const flip = !acyclic && rand() < 0.5;
      all.push(flip ? { from: String(v), to: String(u) } : { from: String(u), to: String(v) });
    }
  }
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, Math.min(m, all.length));
}

/** Cây ngẫu nhiên n đỉnh gốc 1: cha của đỉnh v là một đỉnh nhỏ hơn v. */
function randomTree(n: number, rand: () => number): LayoutLink[] {
  const links: LayoutLink[] = [];
  for (let v = 2; v <= n; v++) {
    links.push({ from: String(1 + Math.floor(rand() * (v - 1))), to: String(v) });
  }
  return links;
}

function expectClean(ids: string[], links: LayoutLink[], nodes: ReturnType<typeof layoutNodes>, note: string) {
  const q = layoutQuality(nodes, links);
  expect(nodes.map((v) => v.id), note).toEqual(ids);
  expect(q.minNodeDist, `${note}: chồng đỉnh`).toBeGreaterThanOrEqual(LAYOUT.nodeGap);
  expect(q.edgeThroughNode, `${note}: cạnh xuyên đỉnh`).toBe(0);
  for (const v of nodes) expect(Number.isFinite(v.x) && Number.isFinite(v.y), note).toBe(true);
}

describe('bố cục tự động của đồ thị', () => {
  it('tất định: cùng đầu vào cho đúng cùng toạ độ, không đụng tới đầu vào', () => {
    const rand = rng(7);
    for (let k = 0; k < 20; k++) {
      const n = 2 + Math.floor(rand() * 9);
      const ids = idsOf(n);
      const links = randomLinks(n, 1 + Math.floor(rand() * 12), rand);
      const frozen = JSON.stringify(links);
      for (const mode of ['auto', 'ring', 'layered', 'tree'] as const) {
        const a = layoutNodes(ids, links, { mode, root: '1' });
        const b = layoutNodes(ids, links, { mode, root: '1' });
        expect(a, `${mode} ${frozen}`).toEqual(b);
      }
      expect(JSON.stringify(links)).toBe(frozen);
    }
  });

  it('auto và ring: không chồng đỉnh, không cạnh xuyên đỉnh, từ thưa tới dày, tới 10 đỉnh', () => {
    const rand = rng(11);
    for (let n = 1; n <= 10; n++) {
      const ids = idsOf(n);
      const most = (n * (n - 1)) / 2;
      for (const m of new Set([0, Math.min(most, n - 1), Math.min(most, n + 2), Math.min(most, 14), most])) {
        for (let k = 0; k < 3; k++) {
          const links = randomLinks(n, m, rand);
          const note = `n=${n} ${JSON.stringify(links.map((l) => `${l.from}-${l.to}`))}`;
          for (const directed of [false, true]) {
            expectClean(ids, links, layoutNodes(ids, links, { directed, root: '1' }), `auto ${note}`);
          }
          expectClean(ids, links, layoutNodes(ids, links, { mode: 'ring' }), `ring ${note}`);
        }
      }
    }
    // Duyệt hết thứ tự trên vòng tới 9 đỉnh nên mất vài giây: nới thời hạn cho máy chậm.
  }, 30_000);

  it('ring: đồ thị vòng và đồ thị phẳng nhỏ không có cạnh cắt nhau', () => {
    const cycle = idsOf(7).map((id, i, all) => ({ from: id, to: all[(i + 1) % all.length] }));
    // Trộn tên đỉnh để thứ tự trên vòng không trùng thứ tự id.
    const mixed = cycle.map((l) => ({ from: String(((Number(l.from) * 3) % 7) + 1), to: String(((Number(l.to) * 3) % 7) + 1) }));
    expect(layoutQuality(layoutNodes(idsOf(7), mixed, { mode: 'ring' }), mixed).crossings).toBe(0);
    const k4 = randomLinks(4, 6, rng(1));
    expect(layoutQuality(layoutNodes(idsOf(4), k4, { mode: 'ring' }), k4).crossings).toBe(1);
  });

  it('layered trên DAG: mọi cung đi từ trái sang phải, không chồng đỉnh', () => {
    const rand = rng(23);
    for (let k = 0; k < 40; k++) {
      const n = 2 + Math.floor(rand() * 7);
      const ids = idsOf(n);
      const links = randomLinks(n, 1 + Math.floor(rand() * 10), rand, true);
      const note = JSON.stringify(links.map((l) => `${l.from}>${l.to}`));
      const nodes = layoutNodes(ids, links, { mode: 'layered', directed: true });
      const at = new Map(nodes.map((v) => [v.id, v]));
      for (const l of links) {
        expect(at.get(l.to)!.x, note).toBeGreaterThan(at.get(l.from)!.x);
      }
      expect(layoutQuality(nodes, links).minNodeDist, note).toBeGreaterThanOrEqual(LAYOUT.nodeGap);
      // Hướng 'down': cung đi từ trên xuống.
      const down = new Map(layoutNodes(ids, links, { mode: 'layered', directed: true, flow: 'down' }).map((v) => [v.id, v]));
      for (const l of links) expect(down.get(l.to)!.y, note).toBeGreaterThan(down.get(l.from)!.y);
    }
  });

  it('layered trên đồ thị vô hướng: tầng là khoảng cách BFS từ gốc', () => {
    const links = [
      { from: '1', to: '2' },
      { from: '1', to: '3' },
      { from: '2', to: '4' },
      { from: '3', to: '4' },
      { from: '4', to: '5' },
    ];
    const at = new Map(layoutNodes(idsOf(5), links, { mode: 'layered', root: '5' }).map((v) => [v.id, v]));
    expect(at.get('5')!.x).toBeLessThan(at.get('4')!.x);
    expect(at.get('2')!.x).toBe(at.get('3')!.x);
    expect(at.get('1')!.x).toBeGreaterThan(at.get('2')!.x);
  });

  it('layered: đồ thị có hướng có chu trình thì xếp vòng, vẫn sạch', () => {
    const links = [
      { from: '1', to: '2' },
      { from: '2', to: '3' },
      { from: '3', to: '1' },
      { from: '3', to: '4' },
    ];
    const nodes = layoutNodes(idsOf(4), links, { mode: 'layered', directed: true });
    expectClean(idsOf(4), links, nodes, 'chu trình');
    expect(nodes).toEqual(layoutNodes(idsOf(4), links, { mode: 'ring' }));
  });

  it('tree: cha ở trên con, cha nằm giữa các con, không cắt nhau, tới 15 đỉnh', () => {
    const rand = rng(31);
    for (let k = 0; k < 40; k++) {
      const n = 1 + Math.floor(rand() * 15);
      const ids = idsOf(n);
      const links = randomTree(n, rand);
      const note = JSON.stringify(links.map((l) => `${l.from}-${l.to}`));
      const nodes = layoutNodes(ids, links, { mode: 'tree', root: '1' });
      expectClean(ids, links, nodes, note);
      expect(layoutQuality(nodes, links).crossings, note).toBe(0);
      const at = new Map(nodes.map((v) => [v.id, v]));
      for (const l of links) expect(at.get(l.to)!.y, note).toBeGreaterThan(at.get(l.from)!.y);
      for (const id of ids) {
        const kids = links.filter((l) => l.from === id).map((l) => at.get(l.to)!.x);
        if (kids.length === 0) continue;
        expect(at.get(id)!.x, note).toBeCloseTo((kids[0] + kids[kids.length - 1]) / 2, 1);
        // Con theo thứ tự cạnh: cạnh viết trước thì nằm bên trái.
        expect([...kids].sort((p, q) => p - q), note).toEqual(kids);
      }
    }
  });

  it('tree: rừng nhiều gốc và hướng trái sang phải', () => {
    const links = [
      { from: '1', to: '2' },
      { from: '1', to: '3' },
      { from: '4', to: '5' },
    ];
    const nodes = layoutNodes(idsOf(6), links, { mode: 'tree', root: ['1', '4'] });
    expectClean(idsOf(6), links, nodes, 'rừng');
    const at = new Map(nodes.map((v) => [v.id, v]));
    expect(at.get('1')!.y).toBe(at.get('4')!.y);
    expect(at.get('6')!.y).toBe(at.get('1')!.y);
    const side = new Map(layoutNodes(idsOf(6), links, { mode: 'tree', root: ['1', '4'], flow: 'right' }).map((v) => [v.id, v]));
    expect(side.get('2')!.x).toBeGreaterThan(side.get('1')!.x);
  });

  it('đồ thị nhỏ nằm trong khung 100 x 70 của cảnh', () => {
    const rand = rng(41);
    for (let k = 0; k < 30; k++) {
      const n = 2 + Math.floor(rand() * 7);
      const links = randomLinks(n, 1 + Math.floor(rand() * 12), rand);
      for (const v of layoutNodes(idsOf(n), links, { root: '1' })) {
        expect(v.x).toBeGreaterThanOrEqual(0);
        expect(v.x).toBeLessThanOrEqual(100);
        expect(v.y).toBeGreaterThanOrEqual(0);
        expect(v.y).toBeLessThanOrEqual(70);
      }
    }
  });

  it('graphFromEdges và layoutGraph: giữ id cạnh, trọng số và hướng', () => {
    const plain = graphFromEdges(3, [[1, 2, 5], [3, 2, -4]], { directed: true, weighted: true });
    expect(plain.nodes.map((v) => v.id)).toEqual(['1', '2', '3']);
    expect(plain.edges).toEqual([
      { id: '1-2', from: '1', to: '2', weight: 5 },
      { id: '3-2', from: '3', to: '2', weight: -4 },
    ]);
    const drawn = layoutGraph(plain);
    expect(drawn.directed).toBe(true);
    expect(drawn.edges).toEqual(plain.edges);
    expect(layoutQuality(drawn.nodes, drawn.edges).minNodeDist).toBeGreaterThanOrEqual(LAYOUT.nodeGap);
    // Đồ thị gốc không bị sửa.
    expect(plain.nodes.every((v) => v.x === 0 && v.y === 0)).toBe(true);
    const named = graphFromEdges(2, [[1, 2]], { directed: false, edgeId: (u, v) => `e${u}${v}` });
    expect(named.edges).toEqual([{ id: 'e12', from: '1', to: '2' }]);
  });
});
