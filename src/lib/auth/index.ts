/**
 * Điểm vào của lớp xác thực.
 *
 * Hiện chỉ có bộ chuyển đổi giả cục bộ; khi nối dịch vụ thật chỉ cần đổi
 * `getAuthProvider`, các trang không phải sửa.
 */
import { useEffect, useState } from 'react';
import { accountEntry, type AccountEntry } from './entry';
import { createMockAuthProvider } from './mockProvider';
import type { AccountProfile, AuthProvider, AuthSession } from './types';

export * from './types';
export { accountEntry, type AccountEntry } from './entry';
export { ACCOUNTS_ENABLED, ACCOUNT_PATHS, accountRoutes, isAccountsEnabled } from './flag';

let provider: AuthProvider | null = null;
const profileListeners = new Set<() => void>();

/** Báo cho các nơi đang hiện biệt danh rằng hồ sơ vừa được lưu. */
export function notifyProfileChanged(): void {
  for (const listener of profileListeners) listener();
}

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

/**
 * Chữ và đường dẫn của mục tài khoản trên header, tự cập nhật khi đăng nhập,
 * đăng xuất hoặc lưu biệt danh mới.
 *
 * Returns
 * -------
 * AccountEntry
 *     Xem `accountEntry`; trong lúc chưa đọc xong phiên thì là "Đăng nhập".
 */
export function useAccountEntry(): AccountEntry {
  const { session } = useAuthSession();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  useEffect(() => {
    setProfile(null);
    if (!session) return;
    let alive = true;
    const load = (): void => {
      getAuthProvider()
        .getProfile()
        .then((p) => {
          if (alive) setProfile(p);
        })
        .catch(() => {
          // Không đọc được hồ sơ thì header hiện tên đăng nhập.
        });
    };
    load();
    profileListeners.add(load);
    return () => {
      alive = false;
      profileListeners.delete(load);
    };
  }, [session]);
  return accountEntry(session, profile);
}
