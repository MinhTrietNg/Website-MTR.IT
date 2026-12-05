import { describe, expect, it } from 'vitest';
import {
  emptyAccountData,
  mergeAccountData,
  mergeProgress,
  type AccountData,
} from '@/lib/auth/accountData';
import type { Collection, StoredRecord } from '@/lib/store/types';

type Note = { text: string };

function live(id: string, updatedAt: number, text: string, clientId = 'c1'): StoredRecord<Note> {
  return { id, updatedAt, clientId, deleted: false, data: { text } };
}

function tomb(id: string, updatedAt: number, clientId = 'c1'): StoredRecord<Note> {
  return { id, updatedAt, clientId, deleted: true, data: null };
}

function coll(...records: StoredRecord<Note>[]): Collection<Note> {
  return Object.fromEntries(records.map((r) => [r.id, r]));
}

function data(
  progress: Record<string, string[]>,
  mistakes: Collection<Note> = {},
  reviews: Collection<Note> = {},
): AccountData<Note, Note> {
  return { version: 1, progress, mistakes, reviews };
}

describe('mergeProgress', () => {
  it('hợp các chủ đề đã xong của mọi môn, không trùng, có thứ tự', () => {
    expect(
      mergeProgress(
        { 'cpp-basics': ['loops', 'hello-cpp'], graph: ['bfs'] },
        { 'cpp-basics': ['hello-cpp', 'arrays'], dp: ['knapsack'] },
      ),
    ).toEqual({
      'cpp-basics': ['arrays', 'hello-cpp', 'loops'],
      dp: ['knapsack'],
      graph: ['bfs'],
    });
  });
});

describe('mergeAccountData', () => {
  it('giữ mục chỉ có ở một bên, cả sổ lỗi lẫn lịch ôn', () => {
    const local = data({}, coll(live('m1', 10, 'máy')), coll(live('r1', 5, 'máy')));
    const account = data({}, coll(live('m2', 20, 'tk')), coll(live('r2', 6, 'tk')));
    const { data: merged, report } = mergeAccountData(local, account);
    expect(Object.keys(merged.mistakes).sort()).toEqual(['m1', 'm2']);
    expect(Object.keys(merged.reviews).sort()).toEqual(['r1', 'r2']);
    expect(report).toEqual({ onlyLocal: 2, onlyAccount: 2, conflicts: 0 });
  });

  it('xung đột: lấy bản mới hơn, bất kể bên nào', () => {
    const local = data({}, coll(live('m1', 30, 'máy mới'), live('m2', 10, 'máy cũ')));
    const account = data({}, coll(live('m1', 20, 'tk cũ'), live('m2', 40, 'tk mới')));
    const { data: merged, report } = mergeAccountData(local, account);
    expect(merged.mistakes.m1).toEqual(live('m1', 30, 'máy mới'));
    expect(merged.mistakes.m2).toEqual(live('m2', 40, 'tk mới'));
    expect(report.conflicts).toBe(2);
  });

  it('bia mộ mới hơn thắng; sửa sau khi xóa thì bản sống thắng', () => {
    const local = data({}, coll(tomb('m1', 50), live('m2', 70, 'sửa lại')));
    const account = data({}, coll(live('m1', 40, 'cũ')), coll());
    const account2 = data({}, coll(tomb('m2', 60)));
    expect(mergeAccountData(local, account).data.mistakes.m1).toEqual(tomb('m1', 50));
    expect(mergeAccountData(local, account2).data.mistakes.m2).toEqual(
      live('m2', 70, 'sửa lại'),
    );
  });

  it('cùng thời điểm: kết quả không phụ thuộc thứ tự đối số', () => {
    const a = data({}, coll(live('m1', 10, 'A', 'client-a')));
    const b = data({}, coll(live('m1', 10, 'B', 'client-b')));
    expect(mergeAccountData(a, b).data).toEqual(mergeAccountData(b, a).data);
    expect(mergeAccountData(a, b).data.mistakes.m1.clientId).toBe('client-b');
  });

  it('bản ghi giống hệt ở hai bên không tính là xung đột', () => {
    const a = data({}, coll(live('m1', 10, 'x')));
    expect(mergeAccountData(a, structuredClone(a)).report).toEqual({
      onlyLocal: 0,
      onlyAccount: 0,
      conflicts: 0,
    });
  });

  it('mã trùng thuộc tính của Object vẫn được giữ', () => {
    const local = JSON.parse(
      '{"__proto__":{"id":"__proto__","updatedAt":1,"clientId":"c","deleted":false,' +
        '"data":{"text":"p"}}}',
    ) as Collection<Note>;
    const account = coll(live('constructor', 2, 'c'));
    const merged = mergeAccountData(data({}, local), data({}, account)).data.mistakes;
    expect(Object.keys(merged).sort()).toEqual(['__proto__', 'constructor']);
    expect(Object.hasOwn(merged, '__proto__')).toBe(true);
  });

  it('không sửa dữ liệu đầu vào', () => {
    const local = data({ a: ['x'] }, coll(live('m1', 1, 'a')));
    const account = data({ a: ['y'] }, coll(live('m1', 2, 'b')));
    const before = structuredClone([local, account]);
    mergeAccountData(local, account);
    expect([local, account]).toEqual(before);
  });

  it('dữ liệu rỗng là phần tử trung hòa', () => {
    const a = data({ s: ['t'] }, coll(live('m1', 1, 'a')), coll(tomb('r1', 2)));
    const empty = emptyAccountData<Note, Note>();
    expect(mergeAccountData(a, empty).data).toEqual(a);
    expect(mergeAccountData(empty, a).data).toEqual(a);
  });

  it('ngẫu nhiên: đủ mọi mục, lấy bản mới nhất, giao hoán', () => {
    let seed = 12345;
    const rand = (n: number): number => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed % n;
    };
    const randColl = (): Collection<Note> => {
      const out: Record<string, StoredRecord<Note>> = {};
      for (let i = rand(8); i > 0; i -= 1) {
        const id = `id${rand(10)}`;
        const t = rand(5);
        const client = `c${rand(3)}`;
        out[id] = rand(4) === 0 ? tomb(id, t, client) : live(id, t, `v${rand(3)}`, client);
      }
      return out;
    };
    const randData = (): AccountData<Note, Note> => {
      const progress: Record<string, string[]> = {};
      for (let i = rand(4); i > 0; i -= 1) {
        progress[`s${rand(3)}`] = [`t${rand(5)}`, `t${rand(5)}`];
      }
      return data(progress, randColl(), randColl());
    };
    for (let round = 0; round < 500; round += 1) {
      const a = randData();
      const b = randData();
      const ab = mergeAccountData(a, b).data;
      expect(ab).toEqual(mergeAccountData(b, a).data);
      for (const key of ['mistakes', 'reviews'] as const) {
        for (const id of new Set([...Object.keys(a[key]), ...Object.keys(b[key])])) {
          const times = [a[key][id]?.updatedAt, b[key][id]?.updatedAt].filter(
            (t): t is number => t !== undefined,
          );
          expect(ab[key][id].updatedAt).toBe(Math.max(...times));
        }
        expect(Object.keys(ab[key]).length).toBe(
          new Set([...Object.keys(a[key]), ...Object.keys(b[key])]).size,
        );
      }
      for (const side of [a, b]) {
        for (const [subject, topics] of Object.entries(side.progress)) {
          for (const t of topics) expect(ab.progress[subject]).toContain(t);
        }
      }
    }
  });
});

describe('dữ liệu bất thường', () => {
  it('tiến độ có môn mang mã __proto__ vẫn được giữ', () => {
    const local = JSON.parse('{"__proto__":["t1"]}') as Record<string, string[]>;
    const merged = mergeProgress(local, { s: ['t2'] });
    expect(Object.keys(merged).sort()).toEqual(['__proto__', 's']);
    expect(Object.hasOwn(merged, '__proto__')).toBe(true);
    expect(merged['__proto__']).toEqual(['t1']);
  });

  it('bản ghi thiếu clientId: vẫn giao hoán', () => {
    const a = { id: 'm1', updatedAt: 1, deleted: false, data: { text: 'a' } };
    const b = live('m1', 1, 'b', 'x');
    const ab = mergeAccountData(data({}, coll(a as never)), data({}, coll(b))).data;
    const ba = mergeAccountData(data({}, coll(b)), data({}, coll(a as never))).data;
    expect(ab).toEqual(ba);
  });
});
