import { describe, expect, it } from 'vitest';
import viz from '../src/visualizer/algorithms/loop-patterns';
import { validateInput } from '../src/visualizer/customInput';

const spec = viz.input!;

describe('ô "Dữ liệu của em" của loop-patterns', () => {
  it('gợi ý nói rõ ô chỉ nhận dãy, không gõ n', () => {
    const hint = spec.fields[0].hint ?? '';
    expect(hint).toContain('không gõ n');
    expect(hint).toContain('1 đến 8 số');
  });

  it('báo lỗi khi dãy có chữ, không chạy với dữ liệu sai', () => {
    const r = validateInput(spec, { a: '1 2 x 4 5' });
    expect(r.values).toBeUndefined();
    expect(r.errors.a).toContain('"x"');
  });

  it('giữ nguyên cách đọc dữ liệu hợp lệ', () => {
    expect(validateInput(spec, { a: '3 -1 4 8 -6' }).values).toEqual({
      a: [3, -1, 4, 8, -6],
    });
    expect(validateInput(spec, { a: '7, -2, 10' }).values).toEqual({ a: [7, -2, 10] });
  });
});
