import { describe, expect, it } from 'vitest';
import loginSource from '@/pages/LoginPage.tsx?raw';
import { usernameProblem } from '@/lib/auth/username';

describe('ô tên đăng nhập báo lỗi khi rời ô', () => {
  it('kiểm tên bằng usernameProblem trong onBlur', () => {
    expect(loginSource).toMatch(/onBlur=\{[\s\S]*?setFieldError\(usernameProblem\(/);
  });

  it('tên có dấu và khoảng trắng là tên sai, nên rời ô sẽ đổi viền', () => {
    expect(usernameProblem('Minh Triết')).not.toBeNull();
  });

  it('ô còn trống thì chưa báo lỗi khi rời ô', () => {
    expect(loginSource).toMatch(/if \(value\.trim\(\) !== ''\) setFieldError/);
  });
});
