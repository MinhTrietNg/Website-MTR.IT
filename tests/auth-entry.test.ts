import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import layoutSource from '@/components/layout/AppLayout.tsx?raw';
import AppLayout from '@/components/layout/AppLayout';
import AccountLink, { AccountLinkView } from '@/lib/auth/AccountLink';
import { accountEntry } from '@/lib/auth/entry';
import { ACCOUNT_PATHS } from '@/lib/auth/flag';
import { notifyProfileChanged, onProfileChanged } from '@/lib/auth';

// Ép cờ tắt để kết quả không phụ thuộc biến môi trường trên máy chạy test
// (ví dụ VITE_FEATURE_ACCOUNTS=true trong .env.local).
vi.mock('@/lib/auth/flag', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth/flag')>()),
  ACCOUNTS_ENABLED: false,
}));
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
  it('chưa đọc xong phiên thì chưa hiện gì, tránh nháy chữ "Đăng nhập"', () => {
    expect(render(createElement(AccountLink))).toBe('');
  });

  it('chưa đăng nhập: liên kết "Đăng nhập" tới trang đăng nhập', () => {
    const html = render(createElement(AccountLinkView, { entry: accountEntry(null, null) }));
    expect(html).toContain(`href="${ACCOUNT_PATHS.login}"`);
    expect(html).toContain('>Đăng nhập<');
  });

  it('đã đăng nhập: hiện biệt danh và trỏ tới hồ sơ', () => {
    const entry = accountEntry(session, profile('Minh Triết'));
    const html = render(createElement(AccountLinkView, { entry }));
    expect(html).toContain(`href="${ACCOUNT_PATHS.profile}"`);
    expect(html).toContain('>Minh Triết<');
    expect(html).toContain('aria-label="Hồ sơ của Minh Triết"');
  });
});

describe('notifyProfileChanged', () => {
  it('báo cho nơi đang nghe, thôi báo sau khi hủy đăng ký', () => {
    const calls: number[] = [];
    const off = onProfileChanged(() => calls.push(1));
    notifyProfileChanged();
    off();
    notifyProfileChanged();
    expect(calls).toHaveLength(1);
  });
});
