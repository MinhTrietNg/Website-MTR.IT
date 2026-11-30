import { describe, expect, it } from 'vitest';
import { diffStats, lineDiff, splitLines } from '@/lib/lineDiff';

describe('splitLines', () => {
  it('bỏ \\r và dòng trống cuối', () => {
    expect(splitLines('a\r\nb\n\n')).toEqual(['a', 'b']);
    expect(splitLines('')).toEqual([]);
  });
});

describe('lineDiff', () => {
  it('hai đoạn giống nhau chỉ có dòng giữ nguyên', () => {
    const d = lineDiff('a\nb', 'a\nb\n');
    expect(d.every((x) => x.kind === 'same')).toBe(true);
    expect(d).toHaveLength(2);
  });

  it('nhận ra dòng thêm, dòng bỏ và giữ thứ tự', () => {
    const d = lineDiff('a\nb\nc', 'a\nx\nc\nd');
    expect(d).toEqual([
      { kind: 'same', text: 'a' },
      { kind: 'del', text: 'b' },
      { kind: 'add', text: 'x' },
      { kind: 'same', text: 'c' },
      { kind: 'add', text: 'd' },
    ]);
    expect(diffStats(d)).toEqual({ added: 2, removed: 1 });
  });

  it('dựng lại được cả hai phía từ diff', () => {
    const before = 'int a;\nint b;\nfor(;;){}\nreturn 0;';
    const after = 'int a;\nlong long b;\nreturn 0;\n// hết';
    const d = lineDiff(before, after);
    const back = d.filter((x) => x.kind !== 'add').map((x) => x.text);
    const fwd = d.filter((x) => x.kind !== 'del').map((x) => x.text);
    expect(back).toEqual(splitLines(before));
    expect(fwd).toEqual(splitLines(after));
    expect(d.filter((x) => x.kind === 'same')).toHaveLength(2);
  });

  it('một phía rỗng', () => {
    expect(lineDiff('', 'a\nb').map((x) => x.kind)).toEqual(['add', 'add']);
    expect(lineDiff('a', '').map((x) => x.kind)).toEqual(['del']);
  });
});
