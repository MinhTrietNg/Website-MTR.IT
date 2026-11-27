import type { Subject } from './types';

/**
 * Danh sách chuyên đề theo thứ tự học đề xuất. Thêm chuyên đề mới: thêm một
 * phần tử ở đây và tạo thư mục `src/content/<id>/` theo cấu trúc sẵn có.
 */
export const subjects: Subject[] = [
  {
    id: 'cpp-basics',
    title: 'Lập trình C++ cơ bản',
    tagline: 'Từ Hello World đến STL và kỹ năng đi thi',
    description:
      'Học C++ từ con số không: biến, điều kiện, vòng lặp, mảng, xâu, hàm, struct, STL, cách nộp bài, đọc/ghi file và gỡ lỗi ngay từ những bài đầu. Mốc THCS: toàn bộ chuyên đề.',
    status: 'available',
    glyph: 'C++',
    track: 'foundation',
    order: 1,
  },
  {
    id: 'algo-basics',
    title: 'Nền tảng thuật toán',
    tagline: 'Độ phức tạp, sắp xếp, tìm kiếm nhị phân, tham lam, quay lui',
    description:
      'Bộ kỹ thuật nền tảng mà gần như mọi đề HSG đều dùng: ước lượng độ phức tạp, sắp xếp, mảng cộng dồn, tìm kiếm nhị phân, quay lui, tham lam và tư duy ad-hoc. Mốc THCS: toàn bộ chuyên đề trừ quét sự kiện (chặng 3, mức THPT). Bài chiến thuật làm đề chỉ luyện câu dễ; nên làm lại một đề HSG THCS trọn vẹn sau khi xong mốc THCS của Số học, Quy hoạch động, Cấu trúc dữ liệu và Đồ thị.',
    status: 'available',
    glyph: 'Alg',
    track: 'foundation',
    order: 2,
  },
  {
    id: 'math',
    title: 'Số học và Tổ hợp',
    tagline: 'Modulo, sàng nguyên tố, đếm tổ hợp',
    description:
      'Nền tảng toán cho lập trình thi đấu: ước bội, số nguyên tố, modulo, lũy thừa nhanh, tổ hợp và các công cụ số học nâng cao. Mốc THCS: chặng 1 và 2. Chặng 1 có thêm bài hình học trên tọa độ (tam giác, hình chữ nhật) mức THCS.',
    status: 'available',
    glyph: 'Σ',
    track: 'core',
    order: 3,
  },
  {
    id: 'dp',
    title: 'Quy hoạch động',
    tagline: 'Trạng thái, chuyển trạng thái và tối ưu',
    description:
      'Từ đệ quy có nhớ đến các bài nền tảng (cái túi, LIS, LCS) và các dạng mở rộng trạng thái: chia đoạn, trên đoạn, bitmask, chữ số, cấu hình thứ k, trò chơi, xác suất. Mốc THCS: chặng 1 và 2, cùng bài chia dãy thành đoạn (bản O(n²)).',
    status: 'available',
    glyph: 'DP',
    track: 'core',
    order: 4,
  },
  {
    id: 'data-structures',
    title: 'Cấu trúc dữ liệu',
    tagline: 'Stack đơn điệu, heap, BIT, Segment Tree',
    description:
      'Các cấu trúc dữ liệu giúp trả lời truy vấn nhanh: stack, heap, set/map, hàng đợi đơn điệu, BIT, sparse table, segment tree lazy, chia căn và persistent. Mốc THCS: chặng 1 và bài hàng đợi đơn điệu.',
    status: 'available',
    glyph: 'DS',
    track: 'core',
    order: 5,
  },
  {
    id: 'graph',
    title: 'Lý thuyết đồ thị',
    tagline: 'Từ BFS/DFS đến khớp cầu, cây khung và LCA',
    description:
      'Lộ trình đồ thị đầy đủ cho kỳ thi HSG: duyệt đồ thị, đường đi ngắn nhất, DSU, cây khung, liên thông nâng cao, kỹ thuật trên cây và phần mở rộng cho VOI. Mốc THCS: chặng 1 và 2, trừ Đồ thị hai phía và Phát hiện chu trình. Học mốc THCS chỉ cần xong Nền tảng thuật toán. Các bài quy hoạch động trên DAG và trên cây cần học Nhập môn quy hoạch động trước. Phân rã nặng nhẹ cần cây phân đoạn (segment tree) ở Cấu trúc dữ liệu.',
    status: 'available',
    glyph: 'G',
    track: 'core',
    order: 6,
  },
  {
    id: 'strings',
    title: 'Xử lý xâu',
    tagline: 'Hash, KMP, Z, Trie và mảng hậu tố',
    description:
      'Thuật toán và cấu trúc dữ liệu trên xâu cho HSG THPT và VOI, từ băm xâu, trie, KMP tới Aho-Corasick, mảng hậu tố. Mốc THCS: không có (dạng bài xâu THCS nằm ở Lập trình C++ cơ bản).',
    status: 'available',
    glyph: 'Str',
    track: 'core',
    order: 7,
  },
  {
    id: 'geometry',
    title: 'Hình học tính toán',
    tagline: 'Tích có hướng, đa giác, bao lồi, đường quét',
    description:
      'Hình học trên tọa độ nguyên bằng vector và tích có hướng: giao đoạn thẳng, diện tích đa giác, bao lồi và đường quét. Mốc THCS: không có (hình học tọa độ bằng công thức mức THCS nằm ở Số học và Tổ hợp, chặng 1).',
    status: 'available',
    glyph: 'xy',
    track: 'advanced',
    order: 8,
  },
  {
    id: 'advanced',
    title: 'Kỹ thuật nâng cao',
    tagline: 'Chia để trị, offline, bitset, tối ưu quy hoạch động',
    description:
      'Các kỹ thuật tổng hợp ở câu khó HSG THPT và đề HSG Quốc gia: chia để trị, chia đôi tập, bitset, xử lý offline và tối ưu quy hoạch động. Mốc THCS: không có.',
    status: 'available',
    glyph: 'VOI',
    track: 'advanced',
    order: 9,
  },
];

export function getSubject(id: string | undefined): Subject | undefined {
  return subjects.find((s) => s.id === id);
}
