/**
 * Logic thuần của màn hình ôn cách quãng: dựng bộ thẻ từ sổ lỗi và câu hỏi
 * cuối bài, chọn thẻ đến hạn, tính lịch sau khi tự đánh giá.
 *
 * Thẻ không chứa nội dung: nó chỉ trỏ tới một mục sổ lỗi hoặc một câu hỏi đã
 * có. Nguồn bị xóa thì thẻ không còn được dựng, dù lịch cũ vẫn nằm trong kho.
 * Mọi hàm nhận thời điểm hiện tại làm tham số để test được trong Node.
 *
 * Notes
 * -----
 * "Hôm nay" và số ngày tới hạn đếm theo ngày lịch của giờ máy. Đổi múi giờ
 * hoặc chỉnh lùi đồng hồ có thể dịch một hạn đi một ngày; chấp nhận được vì
 * người học dùng một múi giờ và không có giờ mùa hè.
 */
import type { QuizQuestion } from '@/content/practice-types';
import { QUIZ_MISTAKE_PREFIX, quizMistakeId, quizMistakeNote } from '@/lib/quiz';
import {
  DAY_MS,
  REVIEW_GRADES,
  REVIEW_LADDER_DAYS,
  gradeCard,
  type Collection,
  type CollectionMap,
  type LiveRecord,
  type MistakeEntry,
  type QuizResult,
  type ReviewCard,
  type ReviewGrade,
  type ReviewRef,
} from '@/lib/store';

/* ---------- Hằng số ---------- */

/** Số thẻ tối đa của một buổi ôn. */
export const SESSION_LIMIT = 20;

/**
 * Câu hỏi em đã làm đúng: lần ôn đầu sau chừng này ngày kể từ lần làm. Phải là
 * một bậc của `REVIEW_LADDER_DAYS`, vì thẻ được coi như đang đứng ở bậc đó.
 */
export const CORRECT_FIRST_DELAY_DAYS = 3;

/**
 * Chuỗi đúng khởi đầu của thẻ câu làm đúng: lần làm đúng ở trang chủ đề được
 * tính như đã leo tới bậc `CORRECT_FIRST_DELAY_DAYS`. Nhờ vậy "Nhớ rõ" ở lần
 * ôn đầu đi tiếp lên bậc kế (7 ngày) chứ không lùi về 1 ngày.
 */
export const CORRECT_FIRST_STREAK =
  Math.max(0, REVIEW_LADDER_DAYS.indexOf(CORRECT_FIRST_DELAY_DAYS)) + 1;

/** Nhãn ba mức tự đánh giá. */
export const GRADE_LABELS: Readonly<Record<ReviewGrade, string>> = {
  forgot: 'Quên',
  hazy: 'Hơi nhớ',
  good: 'Nhớ rõ',
};

/* ---------- Kiểu ---------- */

/** Khóa một chủ đề có câu hỏi cuối bài. */
export interface QuizTopicKey {
  subjectId: string;
  topicId: string;
}

interface ItemBase {
  /** Id bản ghi lịch ôn trong bộ `reviewCards`; cũng là khóa chống trùng. */
  cardId: string;
  /** Lịch hiện tại (thẻ chưa ôn lần nào: lịch khởi đầu suy từ nguồn). */
  card: ReviewCard;
  /** Chưa có lịch trong kho. */
  isNew: boolean;
}

/** Thẻ từ một câu hỏi cuối bài. */
export interface QuestionItem extends ItemBase {
  kind: 'question';
  subjectId: string;
  topicId: string;
  question: QuizQuestion;
  /** Câu đang nằm trong sổ lỗi (em từng trả lời sai). */
  wrong: boolean;
  /** Ghi chú em tự sửa cho câu này trong sổ lỗi; không có thì `undefined`. */
  note?: string;
}

/** Thẻ từ một mục sổ lỗi. */
export interface MistakeItem extends ItemBase {
  kind: 'mistake';
  mistakeId: string;
  entry: MistakeEntry;
}

export type ReviewItem = QuestionItem | MistakeItem;

/** Dữ liệu nguồn để dựng bộ thẻ. */
export interface ReviewSources {
  mistakes: ReadonlyArray<LiveRecord<MistakeEntry>>;
  quizResults: readonly QuizResult[];
  /** Bộ lịch ôn trong kho (kể cả bia mộ). */
  cards: Collection<ReviewCard>;
  /** Câu hỏi của một chủ đề; rỗng khi chủ đề không còn câu hỏi. */
  questionsOf: (subjectId: string, topicId: string) => readonly QuizQuestion[];
}

/* ---------- Khóa và id ---------- */

/** Khóa chuỗi của một chủ đề, dùng cho bảng tra câu hỏi. */
export function topicKey(subjectId: string, topicId: string): string {
  return `${subjectId}/${topicId}`;
}

/**
 * Chủ đề của một mục sổ lỗi sinh từ câu hỏi (`quiz:<chuyên đề>/<chủ đề>:<băm>`).
 *
 * Returns
 * -------
 * QuizTopicKey or None
 *     `null` khi id không đúng dạng (mục tự ghi, mục từ nguồn khác).
 */
export function parseQuizMistakeId(id: string): QuizTopicKey | null {
  if (!id.startsWith(QUIZ_MISTAKE_PREFIX)) return null;
  const rest = id.slice(QUIZ_MISTAKE_PREFIX.length);
  const slash = rest.indexOf('/');
  const colon = rest.lastIndexOf(':');
  if (slash <= 0 || colon <= slash + 1 || colon === rest.length - 1) return null;
  return { subjectId: rest.slice(0, slash), topicId: rest.slice(slash + 1, colon) };
}

/** Id bản ghi lịch ôn của một tham chiếu; cố định nên không sinh thẻ trùng. */
export function reviewCardId(ref: ReviewRef): string {
  if (ref.kind === 'question') return `question:${ref.questionId}`;
  if (ref.kind === 'mistake') return `mistake:${ref.mistakeId}`;
  return `topic:${ref.subjectId}/${ref.topicId}`;
}

/**
 * Các chủ đề cần nạp câu hỏi: chủ đề đã làm câu hỏi cuối bài và chủ đề của
 * các mục sổ lỗi sinh từ câu hỏi. Không trùng, giữ thứ tự gặp.
 */
export function quizTopicsToLoad(
  quizResults: readonly QuizResult[],
  mistakes: ReadonlyArray<LiveRecord<MistakeEntry>>,
): QuizTopicKey[] {
  const seen = new Set<string>();
  const out: QuizTopicKey[] = [];
  const add = (k: QuizTopicKey | null) => {
    if (!k) return;
    const key = topicKey(k.subjectId, k.topicId);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(k);
  };
  for (const r of quizResults) add({ subjectId: r.subjectId, topicId: r.topicId });
  for (const m of mistakes) add(parseQuizMistakeId(m.id));
  return out;
}

/* ---------- Dựng bộ thẻ ---------- */

function sameRef(a: ReviewRef, b: ReviewRef): boolean {
  if (a.kind === 'question' && b.kind === 'question') {
    return a.questionId === b.questionId;
  }
  if (a.kind === 'mistake' && b.kind === 'mistake') return a.mistakeId === b.mistakeId;
  return false;
}

/**
 * Lịch đã lưu của thẻ, hoặc lịch khởi đầu đến hạn tại `firstDueAt`. `standing`
 * là bậc thẻ mới đang đứng (mặc định chưa có bậc nào).
 */
function cardFor(
  cards: Collection<ReviewCard>,
  ref: ReviewRef,
  firstDueAt: number,
  standing: { intervalDays: number; streak: number } = { intervalDays: 0, streak: 0 },
): { cardId: string; card: ReviewCard; isNew: boolean } {
  const cardId = reviewCardId(ref);
  const rec = Object.prototype.hasOwnProperty.call(cards, cardId)
    ? cards[cardId]
    : undefined;
  if (rec && !rec.deleted && sameRef(rec.data.ref, ref)) {
    return { cardId, card: rec.data, isNew: false };
  }
  return { cardId, card: { ref, dueAt: firstDueAt, ...standing }, isNew: true };
}

/**
 * Dựng toàn bộ thẻ ôn từ dữ liệu đã có (cả thẻ chưa đến hạn).
 *
 * - Mỗi câu hỏi của chủ đề đã làm là một thẻ. Câu đang nằm trong sổ lỗi đến
 *   hạn ngay từ lúc ghi lỗi; câu làm đúng đến hạn lần đầu sau
 *   `CORRECT_FIRST_DELAY_DAYS` ngày kể từ lần làm gần nhất và đứng sẵn ở bậc
 *   đó của dãy khoảng ôn.
 * - Mỗi mục sổ lỗi có ghi chú là một thẻ, đến hạn ngay từ lúc tạo. Mục sinh
 *   từ câu hỏi còn tìm thấy câu đó thì gộp vào thẻ câu hỏi (không trùng thẻ).
 * - Lịch trong kho mà nguồn đã mất (mục sổ lỗi bị xóa, câu hỏi bị gỡ) không
 *   sinh thẻ.
 *
 * Returns
 * -------
 * list of ReviewItem
 *     Mỗi `cardId` xuất hiện đúng một lần; thứ tự không có ý nghĩa.
 */
export function buildDeck(sources: ReviewSources): ReviewItem[] {
  const { mistakes, quizResults, cards, questionsOf } = sources;
  const mistakeById = new Map(mistakes.map((m) => [m.id, m]));
  const lastAttempt = new Map<string, number>();
  for (const r of quizResults) {
    if (r.total > 0) lastAttempt.set(topicKey(r.subjectId, r.topicId), r.lastAttemptAt);
  }

  const out = new Map<string, ReviewItem>();
  const usedMistakes = new Set<string>();

  for (const t of quizTopicsToLoad(quizResults, mistakes)) {
    const attemptedAt = lastAttempt.get(topicKey(t.subjectId, t.topicId));
    for (const question of questionsOf(t.subjectId, t.topicId)) {
      const questionId = quizMistakeId(t.subjectId, t.topicId, question.prompt);
      const mistake = mistakeById.get(questionId);
      // Chủ đề chưa làm xong lượt nào: chỉ các câu đã ghi sổ lỗi mới thành thẻ.
      if (!mistake && attemptedAt === undefined) continue;
      const ref: ReviewRef = { kind: 'question', questionId };
      const base = mistake
        ? cardFor(cards, ref, mistake.data.createdAt)
        : cardFor(cards, ref, (attemptedAt ?? 0) + CORRECT_FIRST_DELAY_DAYS * DAY_MS, {
            intervalDays: CORRECT_FIRST_DELAY_DAYS,
            streak: CORRECT_FIRST_STREAK,
          });
      if (out.has(base.cardId)) continue;
      const item: QuestionItem = {
        kind: 'question',
        ...base,
        subjectId: t.subjectId,
        topicId: t.topicId,
        question,
        wrong: !!mistake,
      };
      if (mistake) {
        usedMistakes.add(mistake.id);
        const note = mistake.data.note.trim();
        if (note && note !== quizMistakeNote(question)) item.note = mistake.data.note;
      }
      out.set(base.cardId, item);
    }
  }

  for (const m of mistakes) {
    if (usedMistakes.has(m.id) || m.data.note.trim() === '') continue;
    const ref: ReviewRef = { kind: 'mistake', mistakeId: m.id };
    const base = cardFor(cards, ref, m.data.createdAt);
    if (out.has(base.cardId)) continue;
    out.set(base.cardId, { kind: 'mistake', ...base, mistakeId: m.id, entry: m.data });
  }
  return [...out.values()];
}

/* ---------- Đến hạn ---------- */

/** Cuối ngày (giờ địa phương) của thời điểm `now`, ms. */
export function endOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

/** Thẻ từ sổ lỗi và câu từng sai đi trước câu làm đúng. */
function priority(item: ReviewItem): number {
  return item.kind === 'mistake' || item.wrong ? 0 : 1;
}

/**
 * Các thẻ đến hạn trong ngày của `now` (hạn rơi vào bất kỳ giờ nào hôm nay
 * đều tính), kể cả thẻ quá hạn từ lâu.
 *
 * Returns
 * -------
 * list of ReviewItem
 *     Sổ lỗi và câu từng sai trước; trong mỗi nhóm hạn sớm nhất trước, hòa
 *     thì theo `cardId`.
 */
export function dueItems(deck: readonly ReviewItem[], now: number): ReviewItem[] {
  const limit = endOfDay(now);
  return deck
    .filter((it) => it.card.dueAt <= limit)
    .sort(
      (a, b) =>
        priority(a) - priority(b) ||
        a.card.dueAt - b.card.dueAt ||
        (a.cardId < b.cardId ? -1 : a.cardId > b.cardId ? 1 : 0),
    );
}

/** Thẻ của một buổi: tối đa `limit` thẻ đến hạn đầu tiên. */
export function sessionItems(
  deck: readonly ReviewItem[],
  now: number,
  limit: number = SESSION_LIMIT,
): ReviewItem[] {
  return dueItems(deck, now).slice(0, Math.max(0, Math.floor(limit)));
}

/** Hạn sớm nhất trong các thẻ chưa đến hạn hôm nay; `null` khi không có. */
export function nextDueAt(deck: readonly ReviewItem[], now: number): number | null {
  const limit = endOfDay(now);
  let best: number | null = null;
  for (const it of deck) {
    const due = it.card.dueAt;
    if (due > limit && (best === null || due < best)) best = due;
  }
  return best;
}

/** Số ngày lịch (giờ địa phương) từ hôm nay tới `dueAt`; quá hạn cho số âm. */
export function daysUntil(dueAt: number, now: number): number {
  const a = new Date(now);
  const b = new Date(dueAt);
  const dayA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const dayB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((dayB - dayA) / DAY_MS);
}

/** Cách gọi một hạn ôn: "hôm nay", "ngày mai", "sau 7 ngày". */
export function describeDue(dueAt: number, now: number): string {
  const days = daysUntil(dueAt, now);
  if (days <= 0) return 'hôm nay';
  if (days === 1) return 'ngày mai';
  return `sau ${days} ngày`;
}

/* ---------- Tự đánh giá ---------- */

/**
 * Các mức được chọn cho một thẻ.
 *
 * Parameters
 * ----------
 * answeredWrong : bool
 *     Vừa trả lời sai câu trắc nghiệm của thẻ. Khi đó kết quả đã khách quan
 *     nên không cho chọn "Nhớ rõ".
 */
export function allowedGrades(answeredWrong: boolean): readonly ReviewGrade[] {
  return answeredWrong ? REVIEW_GRADES.filter((g) => g !== 'good') : REVIEW_GRADES;
}

/**
 * Mọi mức trong `grades` đều hẹn cùng một ngày (ví dụ thẻ chưa có bậc: mức
 * nào cũng ngày mai). Giao diện dùng để nói rõ lựa chọn khác nhau ở chỗ nào.
 */
export function sameDueForAll(
  card: ReviewCard,
  grades: readonly ReviewGrade[],
  now: number,
): boolean {
  const days = grades.map((g) => daysUntil(gradeCard(card, g, now).dueAt, now));
  return days.every((d) => d === days[0]);
}

/* ---------- Ghi lịch ---------- */

/** Phần của `LocalStore` mà việc ghi lịch dùng (để test thay bằng kho giả). */
export interface ReviewStoreLike {
  /** `memory` khi kho không ghi được xuống bộ lưu trữ thật (bị chặn, đã đầy). */
  readonly mode?: 'persistent' | 'memory';
  put(name: 'reviewCards', id: string, data: CollectionMap['reviewCards']): unknown;
}

/**
 * Ghi lịch mới của một thẻ sau khi tự đánh giá.
 *
 * Returns
 * -------
 * card : ReviewCard
 *     Lịch mới, luôn được tính để buổi ôn đi tiếp.
 * saved : bool
 *     `false` khi không có kho, ghi ném lỗi (lược đồ mới hơn), hoặc kho chỉ
 *     giữ được trong bộ nhớ (trình duyệt chặn lưu, hết chỗ): lịch sẽ mất khi
 *     đóng trang và thẻ đến hạn lại; giao diện phải báo cho người học.
 */
export function saveGrade(
  store: ReviewStoreLike | null,
  item: ReviewItem,
  grade: ReviewGrade,
  now: number,
): { card: ReviewCard; saved: boolean } {
  const card = gradeCard(item.card, grade, now);
  if (!store) return { card, saved: false };
  try {
    store.put('reviewCards', item.cardId, card);
    return { card, saved: store.mode !== 'memory' };
  } catch {
    return { card, saved: false };
  }
}
