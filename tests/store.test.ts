/**
 * Kiểm tra lớp lưu trữ cục bộ `src/lib/store/`: hợp nhất, lịch ôn, sao lưu,
 * và hành vi khi localStorage không dùng được.
 */
import { describe, expect, it } from 'vitest';
import {
  BackupError,
  COLLECTION_NAMES,
  DAY_MS,
  LocalStore,
  MemoryStorage,
  SCHEMA_VERSION,
  StoreSchemaError,
  collectionKey,
  dueCards,
  exportBackup,
  gradeCard,
  importBackup,
  merge,
  newReviewCard,
  parseBackup,
  schedule,
  validateSolvedProblem,
  type Collection,
  type MistakeEntry,
  type ReviewCard,
  type StorageLike,
  type StoredRecord,
} from '@/lib/store';

const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';

/* ---------- Tiện ích ---------- */

function live<T>(id: string, updatedAt: number, clientId: string, data: T): StoredRecord<T> {
  return { id, updatedAt, clientId, deleted: false, data };
}

function tomb<T>(id: string, updatedAt: number, clientId: string): StoredRecord<T> {
  return { id, updatedAt, clientId, deleted: true, data: null };
}

/** Bộ sinh số giả ngẫu nhiên tất định (mulberry32). */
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

/** Bộ sưu tập ngẫu nhiên nhỏ, cố ý có nhiều trường hợp hòa `updatedAt`. */
function randomCollection(r: () => number): Collection<number> {
  const entries: Array<[string, StoredRecord<number>]> = [];
  for (const id of ['a', 'b', 'c', 'd', '__proto__']) {
    if (r() < 0.3) continue;
    const t = Math.floor(r() * 3);
    const client = r() < 0.5 ? A : B;
    const rec = r() < 0.25 ? tomb<number>(id, t, client) : live(id, t, client, Math.floor(r() * 3));
    entries.push([id, rec]);
  }
  return Object.fromEntries(entries);
}

function clock(start = 1_000): { now: () => number; set: (t: number) => void } {
  let t = start;
  return { now: () => t, set: (v) => (t = v) };
}

/** Bộ lưu trữ mọi thao tác đều ném lỗi (như chế độ riêng tư chặn hẳn). */
class ThrowingStorage implements StorageLike {
  get length(): number {
    throw new Error('SecurityError');
  }
  key(): string | null {
    throw new Error('SecurityError');
  }
  getItem(): string | null {
    throw new Error('SecurityError');
  }
  setItem(): void {
    throw new Error('SecurityError');
  }
  removeItem(): void {
    throw new Error('SecurityError');
  }
}

/** Bộ lưu trữ đọc được nhưng ghi ném QuotaExceededError khi `full` bật. */
class QuotaStorage extends MemoryStorage {
  full = false;
  override setItem(key: string, value: string): void {
    if (this.full) throw new Error('QuotaExceededError');
    super.setItem(key, value);
  }
}

const mistake: MistakeEntry = {
  topicId: 'segment-tree',
  kind: 'overflow',
  note: 'Tổng vượt int, cần long long.',
  source: 'manual',
  createdAt: 500,
};

/* ---------- merge ---------- */

describe('merge', () => {
  it('giao hoán, lũy đẳng, kết hợp trên dữ liệu ngẫu nhiên', () => {
    const r = rng(20261130);
    for (let i = 0; i < 300; i += 1) {
      const x = randomCollection(r);
      const y = randomCollection(r);
      const z = randomCollection(r);
      expect(merge(x, y)).toEqual(merge(y, x));
      expect(merge(x, x)).toEqual(merge(x, {}));
      expect(merge(merge(x, y), y)).toEqual(merge(x, y));
      expect(merge(merge(x, y), z)).toEqual(merge(x, merge(y, z)));
    }
  });

  it('bản cập nhật sau thắng; hòa thì clientId lớn hơn thắng', () => {
    const local = { k: live('k', 10, A, 1) };
    expect(merge(local, { k: live('k', 11, A, 2) }).k).toEqual(live('k', 11, A, 2));
    expect(merge(local, { k: live('k', 9, B, 2) }).k).toEqual(live('k', 10, A, 1));
    expect(merge(local, { k: live('k', 10, B, 2) }).k).toEqual(live('k', 10, B, 2));
    expect(merge({ k: live('k', 10, B, 2) }, local).k).toEqual(live('k', 10, B, 2));
  });

  it('xóa mềm là một bản cập nhật: mới hơn thì thắng, cũ hơn thì thua', () => {
    const local = { k: live('k', 10, A, 1) };
    expect(merge(local, { k: tomb<number>('k', 11, B) }).k.deleted).toBe(true);
    expect(merge(local, { k: tomb<number>('k', 9, B) }).k.deleted).toBe(false);
    // Sửa lại sau khi xóa thì bản ghi sống lại.
    expect(merge({ k: tomb<number>('k', 11, B) }, { k: live('k', 12, A, 3) }).k.deleted).toBe(
      false,
    );
  });

  it('không sửa đầu vào và giữ id "__proto__" như thuộc tính thường', () => {
    const local: Collection<number> = Object.fromEntries([
      ['__proto__', live('__proto__', 1, A, 1)],
    ]);
    const frozen = JSON.stringify(local);
    const out = merge(local, { k: live('k', 1, B, 2) });
    expect(Object.hasOwn(out, '__proto__')).toBe(true);
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
    expect(JSON.stringify(local)).toBe(frozen);
  });
});

/* ---------- schedule / dueCards ---------- */

describe('schedule', () => {
  const ref = { kind: 'topic', subjectId: 'ds', topicId: 'dsu' } as const;

  it('đúng liên tiếp đi theo dãy 1, 3, 7, 16, 35 rồi giữ 35 ngày', () => {
    let card = newReviewCard(ref, 0);
    const seen: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      card = schedule(card, 'correct', 1_000);
      seen.push(card.intervalDays);
      expect(card.streak).toBe(i + 1);
      expect(card.dueAt).toBe(1_000 + card.intervalDays * DAY_MS);
    }
    expect(seen).toEqual([1, 3, 7, 16, 35, 35, 35]);
  });

  it('sai thì về 1 ngày và đặt lại chuỗi đúng; không sửa thẻ cũ', () => {
    const card: ReviewCard = { ref, dueAt: 0, intervalDays: 16, streak: 4 };
    const next = schedule(card, 'wrong', 5_000);
    expect(next).toEqual({ ref, dueAt: 5_000 + DAY_MS, intervalDays: 1, streak: 0 });
    expect(card.streak).toBe(4);
    expect(schedule(next, 'correct', 0).intervalDays).toBe(1);
  });
});

describe('gradeCard', () => {
  const ref = { kind: 'mistake', mistakeId: 'm1' } as const;

  it('nhớ rõ = đúng, quên = sai', () => {
    const card: ReviewCard = { ref, dueAt: 0, intervalDays: 3, streak: 2 };
    expect(gradeCard(card, 'good', 9_000)).toEqual(schedule(card, 'correct', 9_000));
    expect(gradeCard(card, 'forgot', 9_000)).toEqual(schedule(card, 'wrong', 9_000));
  });

  it('hơi nhớ giữ nguyên bậc và chuỗi; thẻ mới thì 1 ngày', () => {
    const fresh = gradeCard(newReviewCard(ref, 0), 'hazy', 2_000);
    expect(fresh).toEqual({ ref, dueAt: 2_000 + DAY_MS, intervalDays: 1, streak: 0 });

    const card: ReviewCard = { ref, dueAt: 0, intervalDays: 7, streak: 3 };
    const next = gradeCard(card, 'hazy', 2_000);
    expect(next).toEqual({ ref, dueAt: 2_000 + 7 * DAY_MS, intervalDays: 7, streak: 3 });
    expect(card.dueAt).toBe(0);
    // Hơi nhớ nhiều lần không làm khoảng ôn giãn ra; nhớ rõ mới lên bậc kế.
    expect(gradeCard(next, 'hazy', 0).intervalDays).toBe(7);
    expect(gradeCard(next, 'good', 0).intervalDays).toBe(16);
  });

  it('chuỗi vượt cuối dãy thì hơi nhớ vẫn giữ 35 ngày', () => {
    const card: ReviewCard = { ref, dueAt: 0, intervalDays: 35, streak: 9 };
    expect(gradeCard(card, 'hazy', 0).intervalDays).toBe(35);
  });
});

describe('dueCards', () => {
  it('chỉ lấy thẻ đến hạn, bỏ thẻ đã xóa, sắp theo hạn rồi id', () => {
    const ref = { kind: 'question', questionId: 'q1' } as const;
    const card = (dueAt: number): ReviewCard => ({ ref, dueAt, intervalDays: 1, streak: 1 });
    const cards: Collection<ReviewCard> = {
      late: live('late', 1, A, card(100)),
      b: live('b', 1, A, card(50)),
      a: live('a', 1, A, card(50)),
      future: live('future', 1, A, card(101)),
      gone: tomb<ReviewCard>('gone', 1, A),
    };
    expect(dueCards(cards, 100).map((r) => r.id)).toEqual(['a', 'b', 'late']);
    expect(dueCards(cards, 0)).toEqual([]);
  });

  it('LocalStore.dueCards đọc từ kho', () => {
    const c = clock();
    const store = new LocalStore({ storage: new MemoryStorage(), now: c.now, clientId: A });
    const ref = { kind: 'mistake', mistakeId: 'm1' } as const;
    store.put('reviewCards', 'c1', newReviewCard(ref, 1_000));
    store.put('reviewCards', 'c2', schedule(newReviewCard(ref, 0), 'correct', 1_000));
    expect(store.dueCards().map((r) => r.id)).toEqual(['c1']);
    expect(store.dueCards(1_000 + DAY_MS).map((r) => r.id)).toEqual(['c1', 'c2']);
  });
});

/* ---------- LocalStore ---------- */

describe('LocalStore', () => {
  it('ghi, đọc và xóa mềm (dòng vẫn còn dưới dạng bia mộ)', () => {
    const c = clock();
    const storage = new MemoryStorage();
    const store = new LocalStore({ storage, now: c.now, clientId: A });
    store.put('mistakes', 'm1', mistake);
    expect(store.get('mistakes', 'm1')).toEqual(mistake);
    c.set(2_000);
    expect(store.remove('mistakes', 'm1')).toBe(true);
    expect(store.remove('mistakes', 'm1')).toBe(false);
    expect(store.get('mistakes', 'm1')).toBeUndefined();
    expect(store.list('mistakes')).toEqual([]);
    expect(store.snapshot('mistakes').m1).toEqual(tomb('m1', 2_000, A));
    const doc = JSON.parse(storage.getItem(collectionKey('mistakes')) ?? 'null') as {
      schema: number;
    };
    expect(doc.schema).toBe(SCHEMA_VERSION);
  });

  it('updatedAt tăng ngặt kể cả khi đồng hồ lùi', () => {
    const c = clock(5_000);
    const store = new LocalStore({ storage: new MemoryStorage(), now: c.now, clientId: A });
    const first = store.put('mistakes', 'm1', mistake);
    c.set(1_000);
    const second = store.put('mistakes', 'm1', { ...mistake, note: 'sửa' });
    expect(second.updatedAt).toBe(first.updatedAt + 1);
    expect(store.get('mistakes', 'm1')?.note).toBe('sửa');
  });

  it('từ chối dữ liệu sai kiểu và ghi chú quá 2000 ký tự', () => {
    const store = new LocalStore({ storage: new MemoryStorage(), clientId: A });
    expect(() => store.put('mistakes', 'm', { ...mistake, note: 'x'.repeat(2001) })).toThrow(
      TypeError,
    );
    expect(() => store.put('mistakes', '', mistake)).toThrow(TypeError);
    expect(store.put('mistakes', 'm', { ...mistake, note: 'x'.repeat(2000) }).deleted).toBe(
      false,
    );
  });

  it('sinh clientId uuid một lần và dùng lại', () => {
    const storage = new MemoryStorage();
    const s1 = new LocalStore({ storage });
    const s2 = new LocalStore({ storage });
    expect(s1.clientId).toMatch(/^[0-9a-f-]{36}$/);
    expect(s2.clientId).toBe(s1.clientId);
  });

  it('lược đồ mới hơn: vẫn đọc được nhưng không ghi đè', () => {
    const storage = new MemoryStorage();
    const raw = JSON.stringify({
      schema: SCHEMA_VERSION + 1,
      records: { m1: { ...live('m1', 1, B, mistake) } },
    });
    storage.setItem(collectionKey('mistakes'), raw);
    const store = new LocalStore({ storage, clientId: A });
    expect(store.get('mistakes', 'm1')).toEqual(mistake);
    expect(() => store.put('mistakes', 'm2', mistake)).toThrow(StoreSchemaError);
    expect(storage.getItem(collectionKey('mistakes'))).toBe(raw);
  });

  it('bỏ từng bản ghi hỏng, cất tài liệu hỏng trước khi ghi đè', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      collectionKey('mistakes'),
      JSON.stringify({
        schema: 1,
        records: { ok: live('ok', 1, A, mistake), bad: { id: 'bad', updatedAt: 'x' } },
      }),
    );
    storage.setItem(collectionKey('quizResults'), '{không phải json');
    const store = new LocalStore({ storage, clientId: A });
    expect(Object.keys(store.snapshot('mistakes'))).toEqual(['ok']);
    expect(store.snapshot('quizResults')).toEqual({});
    expect(storage.getItem(`${collectionKey('quizResults')}.corrupt`)).toBe('{không phải json');
  });
});

/* ---------- localStorage không dùng được ---------- */

describe('localStorage ném lỗi', () => {
  it('mọi thao tác ném lỗi: rơi về bộ nhớ trong, vẫn đọc lại được', () => {
    const store = new LocalStore({ storage: new ThrowingStorage() });
    expect(store.mode).toBe('memory');
    store.put('mistakes', 'm1', mistake);
    expect(store.get('mistakes', 'm1')).toEqual(mistake);
    expect(store.legacyProgress()).toEqual({ done: {}, lastVisit: null });
    expect(() => exportBackup(store)).not.toThrow();
  });

  it('hết dung lượng giữa chừng: giá trị mới giữ trong bộ nhớ, không ném lỗi', () => {
    const storage = new QuotaStorage();
    const store = new LocalStore({ storage, clientId: A, now: () => 10 });
    store.put('mistakes', 'm1', mistake);
    expect(store.mode).toBe('persistent');
    storage.full = true;
    expect(() => store.put('mistakes', 'm2', mistake)).not.toThrow();
    expect(store.mode).toBe('memory');
    expect(store.list('mistakes').map((r) => r.id)).toEqual(['m1', 'm2']);
    // Bộ thật vẫn giữ bản cũ còn nguyên vẹn.
    const persisted = JSON.parse(storage.getItem(collectionKey('mistakes')) ?? '{}') as {
      records: Record<string, unknown>;
    };
    expect(Object.keys(persisted.records)).toEqual(['m1']);
    storage.full = false;
    store.put('mistakes', 'm3', mistake);
    expect(store.mode).toBe('persistent');
  });

  it('truy cập globalThis.localStorage ném lỗi: không làm hỏng khởi tạo', () => {
    const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    try {
      const store = new LocalStore();
      expect(store.mode).toBe('memory');
      store.put('mistakes', 'm1', mistake);
      expect(store.get('mistakes', 'm1')).toEqual(mistake);
    } finally {
      if (desc) Object.defineProperty(globalThis, 'localStorage', desc);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
});

/* ---------- Sao lưu và tiến độ cũ ---------- */

describe('xuất / nhập', () => {
  function seeded(): { store: LocalStore; storage: MemoryStorage } {
    const storage = new MemoryStorage();
    storage.setItem('mtr.progress.ds', JSON.stringify(['seg', 'dsu', 'seg', 3]));
    storage.setItem('mtr.progress.graph', 'hỏng');
    storage.setItem('mtr.last', JSON.stringify({ subjectId: 'ds', topicId: 'dsu', tab: 'code' }));
    const c = clock();
    const store = new LocalStore({ storage, now: c.now, clientId: A });
    store.put('quizResults', 'ds/dsu', {
      subjectId: 'ds',
      topicId: 'dsu',
      correct: 4,
      total: 5,
      attempts: 2,
      lastAttemptAt: 900,
    });
    store.put('mistakes', 'm1', mistake);
    store.put('mistakes', 'm2', { ...mistake, kind: 'edge-case' });
    c.set(1_500);
    store.remove('mistakes', 'm2');
    store.put('reviewCards', 'c1', newReviewCard({ kind: 'mistake', mistakeId: 'm1' }, 1_000));
    store.put('solvedProblems', 'ds/codeforces-4A', {
      subjectId: 'ds',
      problemId: 'codeforces-4A',
      via: 'manual',
      solvedAt: 950,
    });
    return { store, storage };
  }

  it('tròn vòng qua JSON: kho mới nhận đủ dữ liệu, kể cả bia mộ', () => {
    const { store } = seeded();
    const json = JSON.stringify(exportBackup(store, 7_777));
    const target = new LocalStore({ storage: new MemoryStorage(), clientId: B });
    const report = importBackup(target, json);
    expect(report.rejected).toBe(0);
    expect(report.stats.mistakes).toEqual({ added: 2, updated: 0, unchanged: 0 });
    for (const name of COLLECTION_NAMES) {
      expect(target.snapshot(name)).toEqual(store.snapshot(name));
    }
    expect(report.legacyProgress).toEqual({
      done: { ds: ['dsu', 'seg'] },
      lastVisit: { subjectId: 'ds', topicId: 'dsu', tab: 'code' },
    });
    // Nhập lại là lũy đẳng.
    const again = importBackup(target, json);
    expect(again.stats.mistakes).toEqual({ added: 0, updated: 0, unchanged: 2 });
    expect(parseBackup(json).backup).toEqual(exportBackup(store, 7_777));
  });

  it('tệp sao lưu cũ chưa có bài đã qua: vẫn nhập được, không mất dấu đang có', () => {
    const { store } = seeded();
    const old = JSON.parse(JSON.stringify(exportBackup(store))) as {
      collections: Record<string, unknown>;
    };
    delete old.collections.solvedProblems;
    const report = importBackup(store, old);
    expect(report.rejected).toBe(0);
    expect(report.stats.solvedProblems).toEqual({ added: 0, updated: 0, unchanged: 1 });
    expect(store.get('solvedProblems', 'ds/codeforces-4A')?.via).toBe('manual');
  });

  it('bài đã qua: từ chối cách đánh dấu lạ hoặc thiếu trường', () => {
    const store = new LocalStore({ storage: new MemoryStorage(), clientId: A });
    const good = { subjectId: 'ds', problemId: 'p', via: 'codeforces', solvedAt: 1 };
    expect(validateSolvedProblem(good)).toEqual(good);
    for (const bad of [{ ...good, via: 'khac' }, { ...good, problemId: '' }, null, []]) {
      expect(validateSolvedProblem(bad)).toBeNull();
      expect(() => store.put('solvedProblems', 'x', bad as never)).toThrow(TypeError);
    }
  });

  it('nhập là hợp nhất: không đè bản cục bộ mới hơn', () => {
    const { store } = seeded();
    const backup = exportBackup(store);
    const target = new LocalStore({ storage: new MemoryStorage(), clientId: B, now: () => 9e9 });
    target.put('mistakes', 'm1', { ...mistake, note: 'bản mới hơn' });
    target.put('mistakes', 'local-only', mistake);
    importBackup(target, backup);
    expect(target.get('mistakes', 'm1')?.note).toBe('bản mới hơn');
    expect(target.get('mistakes', 'local-only')).toEqual(mistake);
    expect(target.snapshot('mistakes').m2.deleted).toBe(true);
  });

  it('không đổi khóa tiến độ cũ khi xuất hay nhập', () => {
    const { store, storage } = seeded();
    const before = ['mtr.progress.ds', 'mtr.progress.graph', 'mtr.last'].map((k) =>
      storage.getItem(k),
    );
    importBackup(store, exportBackup(store));
    const after = ['mtr.progress.ds', 'mtr.progress.graph', 'mtr.last'].map((k) =>
      storage.getItem(k),
    );
    expect(after).toEqual(before);
  });

  it('từ chối tệp lạ hoặc phiên bản mới hơn; đếm bản ghi hỏng', () => {
    expect(() => parseBackup('không phải json')).toThrow(BackupError);
    expect(() => parseBackup({ format: 'khác', version: 1 })).toThrow(BackupError);
    expect(() => parseBackup({ format: 'mtr.backup', version: 99 })).toThrow(BackupError);
    const { rejected, backup } = parseBackup({
      format: 'mtr.backup',
      version: 1,
      collections: {
        mistakes: {
          ok: live('ok', 1, A, mistake),
          sai: live('khác-id', 1, A, mistake),
          dai: live('dai', 1, A, { ...mistake, note: 'x'.repeat(2001) }),
        },
      },
    });
    expect(rejected).toBe(2);
    expect(Object.keys(backup.collections.mistakes)).toEqual(['ok']);
  });
});
