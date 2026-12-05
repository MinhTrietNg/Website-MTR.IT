/**
 * Cờ tính năng tài khoản.
 *
 * Bật bằng biến môi trường lúc build `VITE_FEATURE_ACCOUNTS=true` (hoặc `1`).
 * Mặc định tắt: khi đó không có route, nút hay chữ nào về tài khoản. Vite thay
 * biến bằng hằng số lúc build, nhưng chunk nạp lười của hai trang tài khoản
 * vẫn có thể được tạo ra; chúng không bao giờ được tải khi cờ tắt.
 */

/** Tên biến môi trường điều khiển cờ. */
export const ACCOUNTS_FLAG_ENV = 'VITE_FEATURE_ACCOUNTS';

/** Đường dẫn của các trang tài khoản. */
export const ACCOUNT_PATHS = {
  login: '/dang-nhap',
  profile: '/ho-so',
} as const;

/** Trang tài khoản mà `App` gắn vào bộ định tuyến. */
export type AccountPage = keyof typeof ACCOUNT_PATHS;

/**
 * Đọc cờ từ một bảng biến môi trường.
 *
 * Parameters
 * ----------
 * env : Record<string, unknown>
 *     Thường là `import.meta.env`; test truyền bảng tự tạo.
 *
 * Returns
 * -------
 * boolean
 *     `true` chỉ khi giá trị là chuỗi `true` hoặc `1`; thiếu hay giá trị khác
 *     đều coi là tắt.
 */
export function isAccountsEnabled(env: Record<string, unknown>): boolean {
  const raw = env[ACCOUNTS_FLAG_ENV];
  if (typeof raw !== 'string') return false;
  const value = raw.trim().toLowerCase();
  return value === 'true' || value === '1';
}

/**
 * Danh sách route tài khoản cần đăng ký.
 *
 * Parameters
 * ----------
 * enabled : boolean
 *     Trạng thái cờ.
 *
 * Returns
 * -------
 * { path: string; page: AccountPage }[]
 *     Rỗng khi cờ tắt, để `/dang-nhap` và `/ho-so` rơi vào trang 404 như mọi
 *     đường dẫn lạ.
 */
export function accountRoutes(
  enabled: boolean,
): { path: string; page: AccountPage }[] {
  if (!enabled) return [];
  return (Object.keys(ACCOUNT_PATHS) as AccountPage[]).map((page) => ({
    path: ACCOUNT_PATHS[page],
    page,
  }));
}

/**
 * Trạng thái cờ của bản build hiện tại.
 *
 * Đọc thẳng `import.meta.env.VITE_FEATURE_ACCOUNTS` (không truyền cả object)
 * để Vite thay được biến bằng hằng số lúc build.
 */
export const ACCOUNTS_ENABLED: boolean = isAccountsEnabled({
  [ACCOUNTS_FLAG_ENV]: import.meta.env.VITE_FEATURE_ACCOUNTS as unknown,
});
