import chinhSach from '../src/content/legal/chinh-sach-du-lieu.md?raw';
import dieuKhoan from '../src/content/legal/dieu-khoan-su-dung.md?raw';
import phuHuynh from '../src/content/legal/danh-cho-phu-huynh.md?raw';
import { describe, expect, it } from 'vitest';
import { parseInline, parseMarkdown, slugify } from '../src/pages/legal/markdown';

// Bộ chuyển markdown tối thiểu của trang văn bản: đúng các cấu trúc mà ba file
// trong src/content/legal dùng, và không biến ngoặc vuông giữ chỗ thành liên kết.

describe('slugify', () => {
  it('bỏ dấu tiếng Việt và nối bằng gạch ngang', () => {
    expect(slugify('Phần 1. Hiện trạng (chưa có tài khoản)')).toBe(
      'phan-1-hien-trang-chua-co-tai-khoan',
    );
    expect(slugify('Đề nghị xóa dữ liệu')).toBe('de-nghi-xoa-du-lieu');
  });
});

describe('parseInline', () => {
  it('nhận chữ đậm, chữ nghiêng, mã và liên kết', () => {
    expect(parseInline('a **đậm** b *nghiêng* `/tien-do` [Kho đề](/de-thi)')).toEqual([
      { kind: 'text', text: 'a ' },
      { kind: 'strong', children: [{ kind: 'text', text: 'đậm' }] },
      { kind: 'text', text: ' b ' },
      { kind: 'em', children: [{ kind: 'text', text: 'nghiêng' }] },
      { kind: 'text', text: ' ' },
      { kind: 'code', text: '/tien-do' },
      { kind: 'text', text: ' ' },
      {
        kind: 'link',
        href: '/de-thi',
        children: [{ kind: 'text', text: 'Kho đề' }],
      },
    ]);
  });

  it('giữ nguyên ngoặc vuông giữ chỗ không kèm đường dẫn', () => {
    expect(parseInline('Thời hạn: [cần rà pháp lý].')).toEqual([
      { kind: 'text', text: 'Thời hạn: [cần rà pháp lý].' },
    ]);
  });

  it('giữ liên kết http, https, mailto, neo # và đường dẫn tương đối', () => {
    for (const href of [
      'http://a.vn',
      'https://a.vn/x',
      'mailto:a@b.vn',
      '#muc-1',
      '/de-thi',
      'phu-huynh',
    ]) {
      expect(parseInline(`[x](${href})`)).toEqual([
        { kind: 'link', href, children: [{ kind: 'text', text: 'x' }] },
      ]);
    }
  });

  it('giao thức khác và đường dẫn // hiện thành chữ thường', () => {
    for (const href of ['javascript:alert`1`', 'JavaScript:x', 'data:text/html,x', '//a.vn']) {
      expect(parseInline(`a [bấm **đây**](${href}) b`)).toEqual([
        { kind: 'text', text: 'a bấm ' },
        { kind: 'strong', children: [{ kind: 'text', text: 'đây' }] },
        { kind: 'text', text: ' b' },
      ]);
    }
  });
});

describe('parseMarkdown', () => {
  it('tách đề mục, đoạn, danh sách và nối dòng tiếp của mục', () => {
    const blocks = parseMarkdown(
      '# Tiêu đề\n\nĐoạn một\ndòng hai.\n\n## Mục\n\n- Một\n  tiếp\n- Hai\n\n1. A\n2. B\n',
    );
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'paragraph', 'heading', 'list', 'list']);
    expect(blocks[1]).toEqual({
      kind: 'paragraph',
      children: [{ kind: 'text', text: 'Đoạn một dòng hai.' }],
    });
    expect(blocks[3]).toMatchObject({
      ordered: false,
      items: [[{ text: 'Một tiếp' }], [{ text: 'Hai' }]],
    });
    expect(blocks[4]).toMatchObject({ ordered: true });
  });

  it('thêm hậu tố cho mã neo trùng', () => {
    const ids = parseMarkdown('## Liên hệ\n\n## Liên hệ\n').map((b) =>
      b.kind === 'heading' ? b.id : '',
    );
    expect(ids).toEqual(['lien-he', 'lien-he-2']);
  });

  it.each([
    ['chinh-sach-du-lieu', chinhSach],
    ['dieu-khoan-su-dung', dieuKhoan],
    ['danh-cho-phu-huynh', phuHuynh],
  ])('văn bản %s: một h1, không còn ký hiệu markdown sót lại', (_name, src) => {
    const blocks = parseMarkdown(src);
    expect(blocks.filter((b) => b.kind === 'heading' && b.level === 1)).toHaveLength(1);
    expect(blocks.filter((b) => b.kind === 'heading').length).toBeGreaterThanOrEqual(5);
    const text = JSON.stringify(blocks);
    expect(text).not.toMatch(/"text":"[^"]*(\*\*|^#|`)/);
  });
});
