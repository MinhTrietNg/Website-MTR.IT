/**
 * Mục tài khoản trên header: chữ hiển thị và đường dẫn, tách khỏi React để
 * test được.
 */
import { ACCOUNT_PATHS } from './flag';
import type { AccountProfile, AuthSession } from './types';

/** Nội dung của mục tài khoản trên header. */
export interface AccountEntry {
  /** Đường dẫn khi bấm vào mục. */
  to: string;
  /** Chữ hiển thị: "Đăng nhập" hoặc biệt danh của người đang đăng nhập. */
  label: string;
  /** `true` khi đã có phiên đăng nhập. */
  signedIn: boolean;
}

/**
 * Chọn chữ và đường dẫn cho mục tài khoản.
 *
 * Parameters
 * ----------
 * session : AuthSession | null
 *     Phiên hiện tại, `null` khi chưa đăng nhập.
 * profile : AccountProfile | null
 *     Hồ sơ đã đọc được; có thể `null` khi chưa đọc xong.
 *
 * Returns
 * -------
 * AccountEntry
 *     Chưa đăng nhập: "Đăng nhập", trỏ tới trang đăng nhập. Đã đăng nhập:
 *     biệt danh (hoặc tên đăng nhập khi chưa có biệt danh), trỏ tới hồ sơ.
 */
export function accountEntry(
  session: AuthSession | null,
  profile: AccountProfile | null,
): AccountEntry {
  if (!session) {
    return { to: ACCOUNT_PATHS.login, label: 'Đăng nhập', signedIn: false };
  }
  const nickname = profile?.nickname.trim() ?? '';
  return {
    to: ACCOUNT_PATHS.profile,
    label: nickname || session.username,
    signedIn: true,
  };
}
