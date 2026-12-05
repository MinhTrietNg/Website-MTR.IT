import { describe, expect, it } from 'vitest';
import { normalizeUsername } from '@/lib/auth/mockProvider';
import { USERNAME_EXAMPLES, usernameProblem } from '@/lib/auth/username';

const SAMPLES = [
  '',
  '   ',
  'ab',
  'abc',
  ' Minh.Triet ',
  'an_lop9',
  'a-b.c_d',
  'minh triet',
  'triết',
  'ĐỨC',
  'minh@x',
  'a!b?c',
  'x'.repeat(32),
  'x'.repeat(33),
  'ẞeta',
];

function accepted(raw: string): boolean {
  try {
    normalizeUsername(raw);
    return true;
  } catch {
    return false;
  }
}

describe('usernameProblem', () => {
  it('khớp đúng luật của bộ giả: hợp lệ ở đây thì đăng nhập được', () => {
    for (const raw of SAMPLES) {
      expect(usernameProblem(raw) === null, raw).toBe(accepted(raw));
    }
  });

  it('ví dụ trong dòng gợi ý đều hợp lệ', () => {
    for (const ex of USERNAME_EXAMPLES) expect(usernameProblem(ex)).toBeNull();
  });

  it('nói đúng chỗ sai', () => {
    expect(usernameProblem('')).toMatch(/chưa nhập/);
    expect(usernameProblem('minh triet')).toMatch(/khoảng trắng/);
    expect(usernameProblem('triết')).toContain('"ế"');
    expect(usernameProblem('minh@x')).toContain('"@"');
    expect(usernameProblem('ab')).toMatch(/ít nhất 3 ký tự, em mới gõ 2/);
    expect(usernameProblem('x'.repeat(33))).toMatch(/tối đa 32 ký tự, em đang gõ 33/);
  });

  it('gộp nhiều chỗ sai vào một câu', () => {
    const msg = usernameProblem('Trí @ Minh') ?? '';
    expect(msg).toMatch(/khoảng trắng/);
    expect(msg).toContain('"í"');
    expect(msg).toContain('"@"');
  });
});
