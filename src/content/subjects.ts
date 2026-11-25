import type { Subject } from './types';

/**
 * Danh sách chuyên đề. Thêm chuyên đề mới: thêm một phần tử ở đây và tạo
 * thư mục `src/content/<id>/` theo cấu trúc của `graph`.
 */
export const subjects: Subject[] = [
  {
    id: 'graph',
    title: 'Lý thuyết đồ thị',
    tagline: 'Từ BFS/DFS đến khớp cầu, cây khung và LCA',
    description:
      'Lộ trình đồ thị đầy đủ cho kỳ thi HSG: lý thuyết ngắn gọn, mô phỏng ' +
      'code C++ chạy từng bước và bài tập chọn lọc.',
    status: 'available',
    glyph: 'G',
  },
  {
    id: 'dp',
    title: 'Quy hoạch động',
    tagline: 'Trạng thái, chuyển trạng thái và tối ưu',
    description: 'Knapsack, LIS, DP trên chữ số, DP bitmask, DP trên cây.',
    status: 'coming-soon',
    glyph: 'DP',
  },
  {
    id: 'data-structures',
    title: 'Cấu trúc dữ liệu',
    tagline: 'Segment Tree, BIT, Sparse Table',
    description: 'Các cấu trúc truy vấn đoạn và kỹ thuật cập nhật lười.',
    status: 'coming-soon',
    glyph: 'DS',
  },
  {
    id: 'math',
    title: 'Số học & Tổ hợp',
    tagline: 'Modulo, sàng nguyên tố, đếm tổ hợp',
    description: 'Nền tảng toán cho lập trình thi đấu.',
    status: 'coming-soon',
    glyph: 'Σ',
  },
];

export function getSubject(id: string | undefined): Subject | undefined {
  return subjects.find((s) => s.id === id);
}
