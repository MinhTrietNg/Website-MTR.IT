import { describe, expect, it } from 'vitest';
import {
  complexityTex,
  listPlaybookIds,
  matchesPlaybookQuery,
  normalizeSearch,
  PLAYBOOK_ORDER,
  playbookNeighbors,
  sortPlaybookIds,
} from '@/content/playbook';

const sample = {
  title: 'Đồ thị là cây: đường đi duy nhất',
  summary: 'Có $n - 1$ cạnh và liên thông thì giữa hai đỉnh chỉ có một đường.',
  signals: ['Đề cho đúng $n - 1$ cạnh hoặc nói rõ "cây".', 'Truy vấn khoảng cách.'],
};

describe('thứ tự sổ tay', () => {
  it('xếp theo mảng thứ tự, id lạ xếp cuối theo bảng chữ cái', () => {
    expect(
      sortPlaybookIds(['viet-trau-doi-chieu', 'zeta', 'n-nho-vet-can', 'alpha', 'bang-n-do-phuc-tap']),
    ).toEqual(['bang-n-do-phuc-tap', 'n-nho-vet-can', 'viet-trau-doi-chieu', 'alpha', 'zeta']);
  });

  it('mọi mẫu có thật đều có trong mảng thứ tự và danh sách theo đúng thứ tự đó', () => {
    const ids = listPlaybookIds();
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual(PLAYBOOK_ORDER.filter((id) => ids.includes(id)));
    expect(ids[0]).toBe('bang-n-do-phuc-tap');
  });

  it('mẫu trước và mẫu sau', () => {
    const ids = ['a', 'b', 'c'];
    expect(playbookNeighbors(ids, 'a')).toEqual({ prev: null, next: 'b' });
    expect(playbookNeighbors(ids, 'b')).toEqual({ prev: 'a', next: 'c' });
    expect(playbookNeighbors(ids, 'c')).toEqual({ prev: 'b', next: null });
    expect(playbookNeighbors(ids, 'khong-co')).toEqual({ prev: null, next: null });
  });
});

describe('lọc sổ tay', () => {
  it('chuẩn hóa bỏ dấu, chữ đ, ký hiệu công thức và khoảng trắng thừa', () => {
    expect(normalizeSearch('  Đồ   THỊ $n$ `x` ')).toBe('do thi n x');
  });

  it('chuỗi rỗng hoặc toàn dấu cách khớp mọi mẫu', () => {
    expect(matchesPlaybookQuery(sample, '')).toBe(true);
    expect(matchesPlaybookQuery(sample, '   ')).toBe(true);
  });

  it('có dấu và không dấu đều khớp, không phân biệt hoa thường', () => {
    expect(matchesPlaybookQuery(sample, 'đường đi')).toBe(true);
    expect(matchesPlaybookQuery(sample, 'duong di')).toBe(true);
    expect(matchesPlaybookQuery(sample, 'CAY')).toBe(true);
  });

  it('tìm cả trong tóm tắt và dấu hiệu, mọi từ phải có mặt', () => {
    expect(matchesPlaybookQuery(sample, 'lien thong')).toBe(true);
    expect(matchesPlaybookQuery(sample, 'truy van khoang cach')).toBe(true);
    expect(matchesPlaybookQuery(sample, 'n - 1')).toBe(true);
    expect(matchesPlaybookQuery(sample, 'cay quy hoach')).toBe(false);
    expect(matchesPlaybookQuery(sample, 'mảng đếm')).toBe(false);
  });
});

describe('độ phức tạp', () => {
  it('bọc $...$ và đổi ký hiệu sang TeX', () => {
    expect(complexityTex('O(n^2)')).toBe('$O(n^2)$');
    expect(complexityTex('$O(n)$')).toBe('$O(n)$');
    expect(complexityTex('O(n log n)')).toBe('$O(n \\log n)$');
    expect(complexityTex('O(2^n · n)')).toBe('$O(2^n \\cdot n)$');
    expect(complexityTex('O(√S · log n)')).toBe('$O(\\sqrt{S} \\cdot \\log n)$');
  });

  it('lời tiếng Việt để ngoài công thức', () => {
    expect(complexityTex('O(n · S) thời gian, O(S) bộ nhớ')).toBe(
      '$O(n \\cdot S)$ thời gian, $O(S)$ bộ nhớ',
    );
    expect(complexityTex('O(số lượt thử · n^2) với n ≤ 8')).toBe(
      '$O($số lượt thử ${}\\cdot n^2)$ với $n \\le 8$',
    );
    expect(complexityTex('O(n log S), S là tổng mọi a_i')).toBe(
      '$O(n \\log S),\\ S$ là tổng mọi $a_i$',
    );
  });
});
