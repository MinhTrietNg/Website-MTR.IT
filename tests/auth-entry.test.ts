import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import layoutSource from '@/components/layout/AppLayout.tsx?raw';
import AppLayout from '@/components/layout/AppLayout';
import AccountLink from '@/lib/auth/AccountLink';
import { accountEntry } from '@/lib/auth/entry';
import { ACCOUNTS_ENABLED, ACCOUNT_PATHS } from '@/lib/auth/flag';
import type { AccountProfile, AuthSession } from '@/lib/auth/types';

const session: AuthSession = {
  userId: 'mock-minh',
  username: 'minh',
  signedInAt: '2026-01-01T00:00:00.000Z',
  provider: 'mock',
};

function profile(nickname: string): AccountProfile {
  return { nickname, ageGroup: null, updatedAt: '2026-01-01T00:00:00.000Z' };
}

function render(node: ReactElement, path = '/'): string {
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, node));
}

describe('accountEntry', () => {
  it('chưa đăng nhập: ghi "Đăng nhập" và trỏ tới trang đăng nhập', () => {
    expect(accountEntry(null, null)).toEqual({
      to: ACCOUNT_PATHS.login,
      label: 'Đăng nhập',
      signedIn: false,
    });
  });

  it('đã đăng nhập: ghi biệt danh và trỏ tới hồ sơ', () => {
    expect(accountEntry(session, profile('Minh Triết'))).toEqual({
      to: ACCOUNT_PATHS.profile,
      label: 'Minh Triết',
      signedIn: true,
    });
  });

  it('chưa đọc được hồ sơ hoặc biệt danh trống thì dùng tên đăng nhập', () => {
    expect(accountEntry(session, null).label).toBe('minh');
    expect(accountEntry(session, profile('   ')).label).toBe('minh');
  });
});

describe('lối vào tài khoản khi cờ tắt', () => {
  it('cờ mặc định tắt trong môi trường test', () => {
    expect(ACCOUNTS_ENABLED).toBe(false);
  });

  it('header, menu và footer không có liên kết hay chữ nào về tài khoản', () => {
    const html = render(createElement(AppLayout, null, 'x'));
    for (const needle of [
      ACCOUNT_PATHS.login,
      ACCOUNT_PATHS.profile,
      'Đăng nhập',
      'Hồ sơ',
      'layout-account',
    ]) {
      expect(html).not.toContain(needle);
    }
    // Menu chuyên đề (phần dùng ở màn hẹp) nằm sẵn trong DOM nên cũng đã được xét.
    expect(html).toContain('subject-menu__panel');
    expect(html).toContain('layout-footer');
  });

  it('mục tài khoản chỉ gắn vào header, sau điều kiện cờ', () => {
    const footer = layoutSource.slice(layoutSource.indexOf('<footer'));
    expect(footer).not.toMatch(/AccountLink|ACCOUNT_PATHS|lib\/auth/);
    expect(layoutSource).toMatch(/ACCOUNTS_ENABLED \? lazy\(/);
  });
});

describe('AccountLink', () => {
  it('trước khi biết phiên thì hiện "Đăng nhập", trỏ tới trang đăng nhập', () => {
    const html = render(createElement(AccountLink));
    expect(html).toContain(`href="${ACCOUNT_PATHS.login}"`);
    expect(html).toContain('Đăng nhập');
  });
});
