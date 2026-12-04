/**
 * Kiểm tra logic ôn cách quãng `src/lib/review.ts`: dựng thẻ từ sổ lỗi và câu
 * hỏi cuối bài, thẻ đến hạn, giới hạn mỗi buổi và lịch sau khi tự đánh giá.
 */
import { describe, expect, it } from 'vitest';
import type { QuizQuestion } from '@/content/practice-types';
import { quizMistakeId, quizMistakeNote, recordQuizMistake } from '@/lib/quiz';
import {
  CORRECT_FIRST_DELAY_DAYS,
  CORRECT_FIRST_STREAK,
  SESSION_LIMIT,
  allowedGrades,
  buildDeck,
  daysUntil,
  describeDue,
  dueItems,
  endOfDay,
  nextDueAt,
  parseQuizMistakeId,
  quizTopicsToLoad,
  reviewCardId,
  sameDueForAll,
  saveGrade,
  sessionItems,
  type ReviewItem,
} from '@/lib/review';
import {
  DAY_MS,
  LocalStore,
  MemoryStorage,
  REVIEW_LADDER_DAYS,
  type MistakeEntry,
  type QuizResult,
  type ReviewGrade,
} from '@/lib/store';

/* ---------- Tiện ích ---------- */

/** 9 giờ sáng (giờ địa phương) của ngày thứ `day` tính từ 10/01/2026. */
function at(day: number, hour = 9): number {
  return new Date(2026, 0, 10 + day, hour).getTime();
}

const Q: QuizQuestion[] = [
  { prompt: 'BFS dùng cấu trúc nào?', choices: ['Hàng đợi', 'Ngăn xếp'], answer: 0, explain: 'Hàng đợi.' },
  { prompt: 'Độ phức tạp BFS?', choices: ['$O(n + m)$', '$O(nm)$'], answer: 0, explain: 'Mỗi cạnh một lần.' },
  { prompt: 'BFS tìm gì?', choices: ['Đường ngắn nhất', 'Cây khung'], answer: 0, explain: 'Số cạnh ít nhất.' },
];

const QUESTIONS: Record<string, QuizQuestion[]> = { 'graph/bfs': Q };

function questionsOf(subjectId: string, topicId: string): QuizQuestion[] {
  return QUESTIONS[`${subjectId}/${topicId}`] ?? [];
}

function newStore(start: number): { store: LocalStore; set: (t: number) => void } {
  let t = start;
  const store = new LocalStore({
    storage: new MemoryStorage(),
    clientId: 'c1',
    now: () => t++,
  });
  return {
    store,
    set: (v) => {
      t = v;
    },
  };
}

function quizResult(lastAttemptAt: number, correct = 2): QuizResult {
  return {
    subjectId: 'graph',
    topicId: 'bfs',
    correct,
    total: Q.length,
    attempts: 1,
    lastAttemptAt,
  };
}

function manual(note: string, createdAt: number): MistakeEntry {
  return { kind: 'overflow', note, source: 'manual', createdAt };
}

/** Bộ thẻ dựng từ trạng thái hiện tại của kho. */
function deckOf(store: LocalStore): ReviewItem[] {
  return buildDeck({
    mistakes: store.list('mistakes'),
    quizResults: store.list('quizResults').map((r) => r.data),
    cards: store.snapshot('reviewCards'),
    questionsOf,
  });
}

function byId(deck: ReviewItem[], cardId: string): ReviewItem {
  const it = deck.find((d) => d.cardId === cardId);
  if (!it) throw new Error(`thiếu thẻ ${cardId}`);
  return it;
}

const questionCard = (i: number) =>
  reviewCardId({ kind: 'question', questionId: quizMistakeId('graph', 'bfs', Q[i].prompt) });

/* ---------- Id ---------- */

describe('parseQuizMistakeId', () => {
  it('tách chuyên đề và chủ đề từ id mục sổ lỗi của câu hỏi', () => {
    const id = quizMistakeId('graph', 'bfs', 'x');
    expect(parseQuizMistakeId(id)).toEqual({ subjectId: 'graph', topicId: 'bfs' });
  });

  it('id khác dạng trả null', () => {
    for (const id of ['abc', 'quiz:', 'quiz:graph', 'quiz:graph/bfs', 'quiz:/bfs:1', 'quiz:g/:1', 'quiz:g/t:']) {
      expect(parseQuizMistakeId(id)).toBeNull();
    }
  });
});

describe('quizTopicsToLoad', () => {
  it('gộp chủ đề đã làm và chủ đề của mục sổ lỗi, không trùng', () => {
    const { store } = newStore(at(0));
    store.put('mistakes', quizMistakeId('graph', 'bfs', 'a'), manual('n', 1));
    store.put('mistakes', quizMistakeId('dp', 'knapsack', 'b'), manual('n', 1));
    store.create('mistakes', manual('tự ghi', 1));
    const topics = quizTopicsToLoad([quizResult(1)], store.list('mistakes'));
    expect(topics.map((t) => `${t.subjectId}/${t.topicId}`).sort()).toEqual([
      'dp/knapsack',
      'graph/bfs',
    ]);
  });
});

/* ---------- Dựng thẻ ---------- */

describe('buildDeck', () => {
  it('chưa có dữ liệu thì không có thẻ', () => {
    const { store } = newStore(at(0));
    expect(deckOf(store)).toEqual([]);
  });

  it('thẻ mới: mục sổ lỗi và câu sai đến hạn ngay, câu đúng chờ vài ngày', () => {
    const { store } = newStore(at(0));
    recordQuizMistake(store, { subjectId: 'graph', topicId: 'bfs', question: Q[0] }, at(0));
    store.put('quizResults', 'graph/bfs', quizResult(at(0)));
    const m = store.create('mistakes', manual('Quên dùng long long', at(0)));

    const deck = deckOf(store);
    expect(deck).toHaveLength(4);
    expect(deck.every((d) => d.isNew)).toBe(true);

    const wrong = byId(deck, questionCard(0));
    expect(wrong.kind === 'question' && wrong.wrong).toBe(true);
    expect(wrong.card).toMatchObject({ dueAt: at(0), intervalDays: 0, streak: 0 });

    const right = byId(deck, questionCard(1));
    expect(right.kind === 'question' && right.wrong).toBe(false);
    expect(right.card).toMatchObject({
      dueAt: at(0) + CORRECT_FIRST_DELAY_DAYS * DAY_MS,
      intervalDays: CORRECT_FIRST_DELAY_DAYS,
      streak: CORRECT_FIRST_STREAK,
    });

    const own = byId(deck, reviewCardId({ kind: 'mistake', mistakeId: m.id }));
    expect(own.kind).toBe('mistake');
    expect(own.card.dueAt).toBe(at(0));

    // Hôm nay chỉ ôn câu sai và mục tự ghi; ba ngày sau thêm hai câu làm đúng.
    expect(dueItems(deck, at(0))).toHaveLength(2);
    expect(dueItems(deck, at(CORRECT_FIRST_DELAY_DAYS))).toHaveLength(4);
  });

  it('không trùng thẻ: mục sổ lỗi của câu hỏi gộp vào thẻ câu hỏi', () => {
    const { store } = newStore(at(0));
    for (const q of Q) {
      recordQuizMistake(store, { subjectId: 'graph', topicId: 'bfs', question: q }, at(0));
    }
    store.put('quizResults', 'graph/bfs', quizResult(at(0), 0));
    const deck = deckOf(store);
    expect(deck).toHaveLength(Q.length);
    expect(new Set(deck.map((d) => d.cardId)).size).toBe(Q.length);
    expect(deck.every((d) => d.kind === 'question')).toBe(true);
  });

  it('không trùng thẻ khi hai câu trong tệp có cùng đề', () => {
    const { store } = newStore(at(0));
    store.put('quizResults', 'graph/bfs', quizResult(at(0)));
    const deck = buildDeck({
      mistakes: [],
      quizResults: store.list('quizResults').map((r) => r.data),
      cards: {},
      questionsOf: () => [Q[0], { ...Q[0] }],
    });
    expect(deck).toHaveLength(1);
  });

  it('chủ đề chưa làm xong lượt nào: chỉ câu đã ghi sổ lỗi thành thẻ', () => {
    const { store } = newStore(at(0));
    recordQuizMistake(store, { subjectId: 'graph', topicId: 'bfs', question: Q[2] }, at(0));
    const deck = deckOf(store);
    expect(deck.map((d) => d.cardId)).toEqual([questionCard(2)]);
  });

  it('ghi chú em tự sửa đi kèm thẻ câu hỏi, ghi chú mặc định thì không', () => {
    const { store } = newStore(at(0));
    const id = recordQuizMistake(
      store,
      { subjectId: 'graph', topicId: 'bfs', question: Q[0] },
      at(0),
    );
    expect(id).not.toBeNull();
    let item = byId(deckOf(store), questionCard(0));
    expect(item.kind === 'question' && item.note).toBeUndefined();

    const entry = store.get('mistakes', id as string) as MistakeEntry;
    expect(entry.note).toBe(quizMistakeNote(Q[0]));
    store.put('mistakes', id as string, { ...entry, note: 'Nhầm với DFS' });
    item = byId(deckOf(store), questionCard(0));
    expect(item.kind === 'question' && item.note).toBe('Nhầm với DFS');
  });

  it('mục sổ lỗi của câu hỏi đã bị gỡ khỏi tệp vẫn ôn được bằng ghi chú', () => {
    const { store } = newStore(at(0));
    const gone: QuizQuestion = { ...Q[0], prompt: 'Câu đã gỡ' };
    const id = recordQuizMistake(
      store,
      { subjectId: 'graph', topicId: 'bfs', question: gone },
      at(0),
    );
    const deck = deckOf(store);
    expect(deck).toHaveLength(1);
    expect(deck[0].kind).toBe('mistake');
    expect(deck[0].cardId).toBe(reviewCardId({ kind: 'mistake', mistakeId: id as string }));
  });

  it('mục sổ lỗi không có ghi chú thì không thành thẻ', () => {
    const { store } = newStore(at(0));
    store.create('mistakes', manual('   ', at(0)));
    expect(deckOf(store)).toEqual([]);
  });

  it('nguồn bị xóa: thẻ biến mất, lịch mồ côi trong kho không gây lỗi', () => {
    const { store, set } = newStore(at(0));
    const m = store.create('mistakes', manual('Tràn int khi nhân', at(0)));
    const keep = store.create('mistakes', manual('Quên ca n = 1', at(0)));
    for (const it of deckOf(store)) saveGrade(store, it, 'good', at(0));
    expect(store.list('reviewCards')).toHaveLength(2);

    set(at(1));
    expect(store.remove('mistakes', m.id)).toBe(true);
    const deck = deckOf(store);
    expect(deck.map((d) => d.kind === 'mistake' && d.mistakeId)).toEqual([keep.id]);
    expect(dueItems(deck, at(1))).toHaveLength(1);
    expect(nextDueAt(deck, at(0))).toBe(at(0) + DAY_MS);
    // Lịch của mục đã xóa vẫn nằm trong kho nhưng không được dựng thành thẻ.
    expect(store.list('reviewCards')).toHaveLength(2);

    // Khôi phục mục (hoàn tác xóa): thẻ quay lại cùng lịch cũ.
    store.put('mistakes', m.id, manual('Tràn int khi nhân', at(0)));
    const back = byId(deckOf(store), reviewCardId({ kind: 'mistake', mistakeId: m.id }));
    expect(back.isNew).toBe(false);
    expect(back.card.streak).toBe(1);
  });

  it('xóa mục sổ lỗi của câu hỏi: câu vẫn là thẻ nếu chủ đề đã làm, hết ưu tiên', () => {
    const { store, set } = newStore(at(0));
    const id = recordQuizMistake(
      store,
      { subjectId: 'graph', topicId: 'bfs', question: Q[0] },
      at(0),
    );
    store.put('quizResults', 'graph/bfs', quizResult(at(0)));
    set(at(1));
    store.remove('mistakes', id as string);
    const item = byId(deckOf(store), questionCard(0));
    expect(item.kind === 'question' && item.wrong).toBe(false);
  });

  it('bỏ qua lịch trong kho trỏ tới thứ khác (id trùng nhưng tham chiếu lệch)', () => {
    const { store } = newStore(at(0));
    const m = store.create('mistakes', manual('ghi chú', at(0)));
    const cardId = reviewCardId({ kind: 'mistake', mistakeId: m.id });
    store.put('reviewCards', cardId, {
      ref: { kind: 'question', questionId: 'khac' },
      dueAt: at(30),
      intervalDays: 35,
      streak: 5,
    });
    const item = byId(deckOf(store), cardId);
    expect(item.isNew).toBe(true);
    expect(item.card.dueAt).toBe(at(0));
  });
});

/* ---------- Lịch sau khi tự đánh giá ---------- */

describe('lịch ôn qua nhiều buổi', () => {
  function setup() {
    const ctx = newStore(at(0));
    const m = ctx.store.create('mistakes', manual('Quên mod sau phép trừ', at(0)));
    const cardId = reviewCardId({ kind: 'mistake', mistakeId: m.id });
    const review = (day: number, grade: ReviewGrade) => {
      ctx.set(at(day));
      const item = byId(deckOf(ctx.store), cardId);
      return saveGrade(ctx.store, item, grade, at(day)).card;
    };
    return { ...ctx, cardId, review };
  }

  it('nhớ rõ liên tiếp: khoảng ôn giãn dần theo dãy rồi dừng ở bậc cuối', () => {
    const { store, cardId, review } = setup();
    let day = 0;
    const seen: number[] = [];
    for (let i = 0; i < REVIEW_LADDER_DAYS.length + 2; i += 1) {
      const card = review(day, 'good');
      seen.push(card.intervalDays);
      // Chưa tới ngày hẹn thì không đến hạn; đúng ngày hẹn thì đến hạn.
      const deck = deckOf(store);
      expect(dueItems(deck, at(day + card.intervalDays - 1))).toEqual([]);
      expect(dueItems(deck, at(day + card.intervalDays))).toHaveLength(1);
      day += card.intervalDays;
    }
    expect(seen).toEqual([1, 3, 7, 16, 35, 35, 35]);
    expect(byId(deckOf(store), cardId).isNew).toBe(false);
  });

  it('quên: quay về 1 ngày, rồi phải leo lại từ đầu', () => {
    const { review } = setup();
    review(0, 'good');
    review(1, 'good');
    const far = review(4, 'good');
    expect(far.intervalDays).toBe(7);
    const forgot = review(11, 'forgot');
    expect(forgot).toMatchObject({ intervalDays: 1, streak: 0, dueAt: at(11) + DAY_MS });
    expect(review(12, 'good').intervalDays).toBe(1);
    expect(review(13, 'good').intervalDays).toBe(3);
  });

  it('hơi nhớ: giữ nguyên khoảng đang có', () => {
    const { review } = setup();
    review(0, 'good');
    review(1, 'good');
    expect(review(4, 'hazy')).toMatchObject({ intervalDays: 3, streak: 2 });
    expect(review(7, 'good').intervalDays).toBe(7);
  });

  it('thẻ quá hạn lâu ngày vẫn đến hạn và tính lịch từ ngày ôn thật', () => {
    const { store, review } = setup();
    review(0, 'good');
    review(1, 'good');
    // Hẹn ngày 4 nhưng 200 ngày sau mới mở lại.
    const deck = deckOf(store);
    const due = dueItems(deck, at(200));
    expect(due).toHaveLength(1);
    expect(daysUntil(due[0].card.dueAt, at(200))).toBe(-196);
    expect(describeDue(due[0].card.dueAt, at(200))).toBe('hôm nay');
    const next = review(200, 'good');
    expect(next.intervalDays).toBe(7);
    expect(next.dueAt).toBe(at(200) + 7 * DAY_MS);
    expect(dueItems(deckOf(store), at(200))).toEqual([]);
  });

  it('hạn rơi vào giờ nào trong ngày cũng tính là đến hạn hôm đó', () => {
    const { store, cardId } = setup();
    // Ôn lúc 21 giờ; sáng hôm sau mở lại thì thẻ đã đến hạn.
    saveGrade(store, byId(deckOf(store), cardId), 'good', at(0, 21));
    expect(dueItems(deckOf(store), at(0, 23))).toEqual([]);
    expect(dueItems(deckOf(store), at(1, 7))).toHaveLength(1);
    expect(endOfDay(at(1, 7))).toBe(new Date(2026, 0, 11, 23, 59, 59, 999).getTime());
  });

  it('không có kho hoặc kho ném lỗi: vẫn trả lịch đã tính', () => {
    const { store } = setup();
    const item = deckOf(store)[0];
    const none = saveGrade(null, item, 'good', at(0));
    expect(none.saved).toBe(false);
    expect(none.card.intervalDays).toBe(1);
    const broken = {
      put: () => {
        throw new Error('đầy');
      },
    };
    const failed = saveGrade(broken, item, 'forgot', at(0));
    expect(failed.saved).toBe(false);
    expect(failed.card.dueAt).toBe(at(0) + DAY_MS);
    // Kho chỉ giữ được trong bộ nhớ (trình duyệt chặn lưu): coi như chưa lưu.
    const memory = { mode: 'memory' as const, put: () => undefined };
    expect(saveGrade(memory, item, 'good', at(0)).saved).toBe(false);
    // Ghi được thì báo đã lưu, và lịch nằm trong kho.
    expect(saveGrade(store, item, 'good', at(0)).saved).toBe(true);
    expect(store.get('reviewCards', item.cardId)?.streak).toBe(1);
  });
});

describe('câu làm đúng ở trang chủ đề', () => {
  function setup() {
    const ctx = newStore(at(0));
    ctx.store.put('quizResults', 'graph/bfs', quizResult(at(0), Q.length));
    const cardId = questionCard(0);
    const review = (day: number, grade: ReviewGrade) => {
      ctx.set(at(day));
      return saveGrade(ctx.store, byId(deckOf(ctx.store), cardId), grade, at(day)).card;
    };
    return { ...ctx, cardId, review };
  }

  it('chờ 3 ngày rồi nhớ rõ: khoảng ôn đi tiếp 7, 16, 35, không lùi về 1', () => {
    const { store, review } = setup();
    expect(dueItems(deckOf(store), at(CORRECT_FIRST_DELAY_DAYS - 1))).toEqual([]);
    let day = CORRECT_FIRST_DELAY_DAYS;
    const seen: number[] = [CORRECT_FIRST_DELAY_DAYS];
    for (let i = 0; i < 4; i += 1) {
      const card = review(day, 'good');
      // Mỗi lần nhớ rõ, khoảng ôn không được ngắn hơn lần trước.
      expect(card.intervalDays).toBeGreaterThanOrEqual(seen[seen.length - 1]);
      seen.push(card.intervalDays);
      day += card.intervalDays;
    }
    expect(seen).toEqual([3, 7, 16, 35, 35]);
  });

  it('hơi nhớ ở lần ôn đầu giữ 3 ngày, quên về 1 ngày', () => {
    expect(setup().review(3, 'hazy')).toMatchObject({ intervalDays: 3, streak: 2 });
    expect(setup().review(3, 'forgot')).toMatchObject({ intervalDays: 1, streak: 0 });
  });

  it('bậc khởi đầu khớp dãy khoảng ôn', () => {
    expect(REVIEW_LADDER_DAYS[CORRECT_FIRST_STREAK - 1]).toBe(CORRECT_FIRST_DELAY_DAYS);
  });
});

describe('allowedGrades / sameDueForAll', () => {
  it('vừa trả lời sai thì không được chọn nhớ rõ', () => {
    expect(allowedGrades(false)).toEqual(['forgot', 'hazy', 'good']);
    expect(allowedGrades(true)).toEqual(['forgot', 'hazy']);
  });

  it('thẻ chưa có bậc: mức nào cũng hẹn ngày mai; thẻ đã có bậc thì khác nhau', () => {
    const ref = { kind: 'mistake', mistakeId: 'm' } as const;
    const fresh = { ref, dueAt: at(0), intervalDays: 0, streak: 0 };
    expect(sameDueForAll(fresh, allowedGrades(false), at(0))).toBe(true);
    const standing = { ref, dueAt: at(0), intervalDays: 3, streak: 2 };
    expect(sameDueForAll(standing, allowedGrades(false), at(0))).toBe(false);
    expect(sameDueForAll(standing, ['hazy'], at(0))).toBe(true);
  });
});

/* ---------- Buổi ôn ---------- */

describe('sessionItems', () => {
  function many(n: number) {
    const ctx = newStore(at(0));
    for (let i = 0; i < n; i += 1) {
      ctx.store.put('mistakes', `m${String(i).padStart(2, '0')}`, manual(`lỗi ${i}`, at(0) + i));
    }
    return ctx;
  }

  it('giới hạn số thẻ mỗi buổi, phần còn lại để buổi sau', () => {
    const { store } = many(SESSION_LIMIT + 5);
    const deck = deckOf(store);
    expect(dueItems(deck, at(0))).toHaveLength(SESSION_LIMIT + 5);
    const first = sessionItems(deck, at(0));
    expect(first).toHaveLength(SESSION_LIMIT);
    for (const it of first) saveGrade(store, it, 'good', at(0));

    const rest = sessionItems(deckOf(store), at(0));
    expect(rest).toHaveLength(5);
    expect(rest.some((r) => first.some((f) => f.cardId === r.cardId))).toBe(false);
    for (const it of rest) saveGrade(store, it, 'good', at(0));
    expect(sessionItems(deckOf(store), at(0))).toEqual([]);
  });

  it('giới hạn tùy chỉnh; 0 hoặc âm cho buổi rỗng', () => {
    const { store } = many(4);
    const deck = deckOf(store);
    expect(sessionItems(deck, at(0), 3)).toHaveLength(3);
    expect(sessionItems(deck, at(0), 0)).toEqual([]);
    expect(sessionItems(deck, at(0), -2)).toEqual([]);
  });

  it('thứ tự: sổ lỗi và câu từng sai trước câu làm đúng, rồi hạn sớm trước', () => {
    const { store } = newStore(at(0));
    recordQuizMistake(store, { subjectId: 'graph', topicId: 'bfs', question: Q[1] }, at(2));
    store.put('quizResults', 'graph/bfs', quizResult(at(0)));
    const m = store.create('mistakes', manual('tự ghi', at(1)));
    const order = dueItems(deckOf(store), at(10)).map((d) => d.cardId);
    expect(order.slice(0, 2)).toEqual([
      reviewCardId({ kind: 'mistake', mistakeId: m.id }),
      questionCard(1),
    ]);
    expect(order.slice(2).sort()).toEqual([questionCard(0), questionCard(2)].sort());
  });
});

describe('nextDueAt / describeDue', () => {
  it('hạn sớm nhất trong các thẻ chưa đến hạn; không có thì null', () => {
    const { store } = newStore(at(0));
    expect(nextDueAt(deckOf(store), at(0))).toBeNull();
    store.put('mistakes', 'a', manual('a', at(0)));
    store.put('mistakes', 'b', manual('b', at(0)));
    const deck = deckOf(store);
    expect(nextDueAt(deck, at(0))).toBeNull();
    saveGrade(store, byId(deck, 'mistake:a'), 'good', at(0));
    saveGrade(store, byId(deck, 'mistake:b'), 'good', at(0));
    saveGrade(store, byId(deckOf(store), 'mistake:b'), 'good', at(0));
    expect(nextDueAt(deckOf(store), at(0))).toBe(at(0) + DAY_MS);
    expect(nextDueAt(deckOf(store), at(1))).toBe(at(0) + 3 * DAY_MS);
  });

  it('gọi tên hạn ôn theo ngày lịch', () => {
    expect(describeDue(at(0, 23), at(0, 8))).toBe('hôm nay');
    expect(describeDue(at(1, 1), at(0, 23))).toBe('ngày mai');
    expect(describeDue(at(7), at(0))).toBe('sau 7 ngày');
    expect(describeDue(at(-3), at(0))).toBe('hôm nay');
  });
});
