/**
 * Kiểm tra tên đăng nhập ngay trên biểu mẫu, nói đúng chỗ sai.
 *
 * Luật trùng với `normalizeUsername` của bộ giả: sau khi bỏ khoảng trắng hai
 * đầu và đổi sang chữ thường, tên gồm 3 đến 32 ký tự a-z, 0-9, `.`, `_`, `-`.
 */

/** Độ dài tối thiểu của tên đăng nhập. */
export const USERNAME_MIN = 3;
/** Độ dài tối đa của tên đăng nhập. */
export const USERNAME_MAX = 32;

/** Dòng gợi ý luật đặt tên, hiện sẵn dưới nhãn ô nhập. */
export const USERNAME_RULE =
  `${USERNAME_MIN} đến ${USERNAME_MAX} ký tự: chữ không dấu, số, dấu chấm, ` +
  'gạch dưới hoặc gạch ngang; không có khoảng trắng.';

/** Ví dụ tên hợp lệ hiện kèm dòng gợi ý. */
export const USERNAME_EXAMPLES = ['minh.triet', 'an_lop9'] as const;

const ALLOWED = /^[a-z0-9._-]$/;

function quoteList(chars: string[]): string {
  return chars.map((c) => `"${c}"`).join(', ');
}

/**
 * Tìm chỗ sai trong tên đăng nhập.
 *
 * Parameters
 * ----------
 * raw : string
 *     Chữ người học gõ vào ô.
 *
 * Returns
 * -------
 * string | null
 *     Câu nói rõ chỗ sai (có thể gộp nhiều chỗ), hoặc `null` khi tên hợp lệ.
 */
export function usernameProblem(raw: string): string | null {
  const name = raw.trim().toLowerCase();
  if (name === '') return 'Em chưa nhập tên đăng nhập.';

  const chars = [...name];
  const spaced = chars.some((c) => /\s/.test(c));
  const accented = new Set<string>();
  const symbols = new Set<string>();
  for (const c of chars) {
    if (ALLOWED.test(c) || /\s/.test(c)) continue;
    if (/\p{L}/u.test(c)) accented.add(c);
    else symbols.add(c);
  }

  const problems: string[] = [];
  if (spaced) problems.push('Bỏ khoảng trắng ở giữa tên.');
  if (accented.size > 0) {
    problems.push(`Gõ không dấu thay cho ${quoteList([...accented])}.`);
  }
  if (symbols.size > 0) {
    problems.push(`Bỏ ký tự ${quoteList([...symbols])}.`);
  }
  if (problems.length > 0) return problems.join(' ');

  if (chars.length < USERNAME_MIN) {
    return `Tên cần ít nhất ${USERNAME_MIN} ký tự, em mới gõ ${chars.length}.`;
  }
  if (chars.length > USERNAME_MAX) {
    return `Tên dài tối đa ${USERNAME_MAX} ký tự, em đang gõ ${chars.length}.`;
  }
  return null;
}
