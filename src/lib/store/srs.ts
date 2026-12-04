/**
 * Lịch ôn cách quãng đơn giản: khoảng giãn dần 1, 3, 7, 16, 35 ngày.
 *
 * Trả lời đúng thì lên bậc kế (dừng ở 35 ngày); sai thì về 1 ngày và đặt lại
 * chuỗi đúng liên tiếp. Tự đánh giá ba mức (`gradeCard`) thêm mức "hơi nhớ":
 * giữ nguyên bậc đang đứng. Mọi hàm ở đây là hàm thuần.
 */
import type { ReviewCard, ReviewRef } from './collections';
import type { Collection, LiveRecord } from './types';

/** Một ngày tính bằng ms. */
export const DAY_MS = 86_400_000;

/** Dãy khoảng ôn (ngày) theo số lần đúng liên tiếp. */
export const REVIEW_LADDER_DAYS: readonly number[] = [1, 3, 7, 16, 35];

/** Kết quả một lần ôn. */
export type ReviewOutcome = 'correct' | 'wrong';

/**
 * Tạo thẻ mới, đến hạn ngay.
 *
 * Parameters
 * ----------
 * ref : ReviewRef
 *     Thứ cần ôn.
 * now : int
 *     Thời điểm hiện tại, ms.
 */
export function newReviewCard(ref: ReviewRef, now: number): ReviewCard {
  return { ref, dueAt: now, intervalDays: 0, streak: 0 };
}

/**
 * Lịch mới của thẻ sau một lần ôn.
 *
 * Parameters
 * ----------
 * card : ReviewCard
 *     Thẻ trước khi ôn.
 * outcome : {'correct', 'wrong'}
 *     Kết quả lần ôn.
 * now : int
 *     Thời điểm ôn, ms; hạn kế = `now + intervalDays * DAY_MS`.
 *
 * Returns
 * -------
 * ReviewCard
 *     Thẻ mới; không sửa `card`. Ôn sớm hơn hạn vẫn được tính.
 */
export function schedule(card: ReviewCard, outcome: ReviewOutcome, now: number): ReviewCard {
  const streak = outcome === 'correct' ? card.streak + 1 : 0;
  const last = REVIEW_LADDER_DAYS.length - 1;
  const intervalDays =
    outcome === 'correct' ? REVIEW_LADDER_DAYS[Math.min(streak - 1, last)] : 1;
  return { ...card, streak, intervalDays, dueAt: now + intervalDays * DAY_MS };
}

/** Mức tự đánh giá sau khi lật thẻ: quên, hơi nhớ, nhớ rõ. */
export const REVIEW_GRADES = ['forgot', 'hazy', 'good'] as const;
export type ReviewGrade = (typeof REVIEW_GRADES)[number];

/**
 * Lịch mới của thẻ theo mức tự đánh giá.
 *
 * Parameters
 * ----------
 * card : ReviewCard
 *     Thẻ trước khi ôn.
 * grade : {'forgot', 'hazy', 'good'}
 *     `forgot`: về 1 ngày, chuỗi về 0. `good`: lên bậc kế của dãy
 *     `REVIEW_LADDER_DAYS`. `hazy`: giữ bậc đang đứng (thẻ chưa có bậc thì
 *     1 ngày), chuỗi không đổi.
 * now : int
 *     Thời điểm ôn, ms.
 *
 * Returns
 * -------
 * ReviewCard
 *     Thẻ mới; không sửa `card`.
 */
export function gradeCard(card: ReviewCard, grade: ReviewGrade, now: number): ReviewCard {
  if (grade === 'forgot') return schedule(card, 'wrong', now);
  if (grade === 'good') return schedule(card, 'correct', now);
  const last = REVIEW_LADDER_DAYS.length - 1;
  const intervalDays =
    card.streak > 0 ? REVIEW_LADDER_DAYS[Math.min(card.streak - 1, last)] : 1;
  return { ...card, intervalDays, dueAt: now + intervalDays * DAY_MS };
}

/**
 * Các thẻ đã đến hạn, bỏ thẻ đã xóa mềm.
 *
 * Parameters
 * ----------
 * cards : Collection[ReviewCard]
 *     Bộ sưu tập thẻ.
 * now : int
 *     Thời điểm hiện tại, ms.
 *
 * Returns
 * -------
 * list of LiveRecord[ReviewCard]
 *     Sắp theo hạn sớm nhất trước, hòa thì theo id.
 */
export function dueCards(
  cards: Collection<ReviewCard>,
  now: number,
): Array<LiveRecord<ReviewCard>> {
  const out: Array<LiveRecord<ReviewCard>> = [];
  for (const rec of Object.values(cards)) {
    if (!rec.deleted && rec.data.dueAt <= now) out.push(rec);
  }
  return out.sort((a, b) => a.data.dueAt - b.data.dueAt || (a.id < b.id ? -1 : 1));
}
