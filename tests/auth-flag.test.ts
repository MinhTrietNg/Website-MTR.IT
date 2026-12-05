import { describe, expect, it } from 'vitest';
import appSource from '@/App.tsx?raw';
import { matchRoutes, type RouteObject } from 'react-router-dom';
import {
  ACCOUNTS_ENABLED,
  ACCOUNTS_FLAG_ENV,
  ACCOUNT_PATHS,
  accountRoutes,
  isAccountsEnabled,
} from '@/lib/auth/flag';

/** Bảng route giống `App`: vài trang có sẵn, route tài khoản, rồi trang 404. */
function appRoutes(enabled: boolean): RouteObject[] {
  return [
    { path: '/', id: 'home' },
    { path: '/tien-do', id: 'progress' },
    { path: '/on-tap', id: 'review' },
    ...accountRoutes(enabled).map((r) => ({ path: r.path, id: r.page })),
    { path: '*', id: 'not-found' },
  ];
}

function matchedId(routes: RouteObject[], pathname: string): string | undefined {
  return matchRoutes(routes, pathname)?.at(-1)?.route.id;
}

describe('isAccountsEnabled', () => {
  it('tắt khi thiếu biến hoặc giá trị không phải true/1', () => {
    expect(isAccountsEnabled({})).toBe(false);
    for (const v of ['', 'false', '0', 'no', 'yes', ' ', undefined, true, 1]) {
      expect(isAccountsEnabled({ [ACCOUNTS_FLAG_ENV]: v })).toBe(false);
    }
  });

  it('bật khi giá trị là true hoặc 1, không phân biệt hoa thường', () => {
    for (const v of ['true', 'TRUE', ' True ', '1']) {
      expect(isAccountsEnabled({ [ACCOUNTS_FLAG_ENV]: v })).toBe(true);
    }
  });

  it('mặc định tắt trong môi trường không đặt biến', () => {
    expect(ACCOUNTS_ENABLED).toBe(false);
  });
});

describe('route tài khoản theo cờ', () => {
  it('cờ tắt: không đăng ký route nào', () => {
    expect(accountRoutes(false)).toEqual([]);
  });

  it('cờ tắt: /dang-nhap và /ho-so rơi vào trang 404', () => {
    const routes = appRoutes(false);
    expect(matchedId(routes, ACCOUNT_PATHS.login)).toBe('not-found');
    expect(matchedId(routes, ACCOUNT_PATHS.profile)).toBe('not-found');
  });

  it('cờ tắt: các trang có sẵn vẫn khớp như cũ', () => {
    const routes = appRoutes(false);
    expect(matchedId(routes, '/')).toBe('home');
    expect(matchedId(routes, '/tien-do')).toBe('progress');
    expect(matchedId(routes, '/on-tap')).toBe('review');
  });

  it('cờ bật: có /dang-nhap và /ho-so', () => {
    expect(accountRoutes(true)).toEqual([
      { path: '/dang-nhap', page: 'login' },
      { path: '/ho-so', page: 'profile' },
    ]);
    const routes = appRoutes(true);
    expect(matchedId(routes, '/dang-nhap')).toBe('login');
    expect(matchedId(routes, '/ho-so')).toBe('profile');
    expect(matchedId(routes, '/on-tap')).toBe('review');
  });

  it('App chỉ đăng ký route tài khoản qua cờ', () => {
    const app = appSource;
    expect(app).toContain('accountRoutes(ACCOUNTS_ENABLED)');
    expect(app).not.toContain(ACCOUNT_PATHS.login);
    expect(app).not.toContain(ACCOUNT_PATHS.profile);
  });
});
