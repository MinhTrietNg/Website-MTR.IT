/**
 * Điểm vào của lớp xác thực.
 *
 * Hiện chỉ có bộ chuyển đổi giả cục bộ; khi nối dịch vụ thật chỉ cần đổi
 * `getAuthProvider`, các trang không phải sửa.
 */
import { useEffect, useState } from 'react';
import { createMockAuthProvider } from './mockProvider';
import type { AuthProvider, AuthSession } from './types';

export * from './types';
export { ACCOUNTS_ENABLED, ACCOUNT_PATHS, accountRoutes, isAccountsEnabled } from './flag';

let provider: AuthProvider | null = null;

/** Bộ chuyển đổi dùng chung cho cả ứng dụng, tạo ở lần gọi đầu. */
export function getAuthProvider(): AuthProvider {
  provider ??= createMockAuthProvider();
  return provider;
}

/**
 * Phiên hiện tại cho component React, tự cập nhật khi đăng nhập hoặc đăng xuất.
 *
 * Returns
 * -------
 * { session: AuthSession | null; loading: boolean }
 *     `loading` là `true` tới khi đọc xong phiên lần đầu.
 */
export function useAuthSession(): { session: AuthSession | null; loading: boolean } {
  const [state, setState] = useState<{ session: AuthSession | null; loading: boolean }>({
    session: null,
    loading: true,
  });
  useEffect(() => {
    const auth = getAuthProvider();
    let alive = true;
    const off = auth.onChange((session) => {
      if (alive) setState({ session, loading: false });
    });
    void auth.getSession().then((session) => {
      if (alive) setState({ session, loading: false });
    });
    return () => {
      alive = false;
      off();
    };
  }, []);
  return state;
}
