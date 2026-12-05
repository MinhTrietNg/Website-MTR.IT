import { describe, expect, it } from 'vitest';
import loginSource from '@/pages/LoginPage.tsx?raw';
import profileSource from '@/pages/ProfilePage.tsx?raw';
import mockSource from '@/lib/auth/mockProvider.ts?raw';
import { AGE_GROUPS } from '@/lib/auth/types';

const SOURCES = { loginSource, profileSource, mockSource };

describe('lời văn trang tài khoản', () => {
  it('xưng "em" như các trang khác, không xưng "bạn"', () => {
    for (const [name, src] of Object.entries(SOURCES)) {
      expect(src, name).not.toMatch(/\b[Bb]ạn\b/u);
    }
  });

  it('nói rõ đăng nhập không mật khẩu và không nên dùng trên máy dùng chung', () => {
    for (const src of [loginSource, profileSource]) {
      expect(src).toMatch(/mật khẩu/);
      expect(src).toMatch(/máy dùng chung/);
    }
  });

  it('nhãn nhóm tuổi có kèm cấp học hoặc lớp', () => {
    for (const g of AGE_GROUPS) expect(g.label).toMatch(/\((tiểu học|lớp|đã học)/);
  });

  it('trong thẻ có đường quay lại học', () => {
    expect(loginSource).toMatch(/<BackToLearning \/>/);
    expect(profileSource).toMatch(/<BackToLearning \/>/);
  });
});
