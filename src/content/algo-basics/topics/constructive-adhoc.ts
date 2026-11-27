import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'constructive-adhoc',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài **ad-hoc** không thuộc thuật toán quen thuộc nào: phải tự tìm ra tính chất riêng của bài. Bài **xây dựng** (constructive) yêu cầu in ra **một** cấu hình thỏa điều kiện, hoặc báo không tồn tại.',
        },
        {
          type: 'p',
          text: 'Ví dụ: xếp các số `1..n` thành một dãy sao cho hai số đứng cạnh nhau **không hơn kém nhau đúng 1**. Thử tay: `n = 1` được `1`. `n = 2`, `n = 3` thử hết đều không được. `n = 4`: `2 4 1 3` được. Từ đó thấy quy luật: **in hết số chẵn rồi in hết số lẻ**. Hai số chẵn liền nhau cách 2, hai số lẻ liền nhau cách 2, chỗ nối (số chẵn lớn nhất với `1`) cách ít nhất 3 khi `n ≥ 4`.',
        },
        {
          type: 'p',
          text: 'Vì sao `n = 3` không được? Số `2` hơn kém đúng 1 với cả `1` lẫn `3`. Nếu `2` đứng giữa thì cả hai hàng xóm đều vi phạm; nếu `2` đứng ở đầu hoặc cuối thì hàng xóm duy nhất của nó vẫn là `1` hoặc `3`. Mọi cách xếp đều sai. Đây là cách **chứng minh không tồn tại**.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Thử tay** vài trường hợp nhỏ, hoặc viết chương trình **vét cạn** in đáp án cho `n = 1..8` để nhìn ra quy luật.',
            'Tìm **bất biến**: đại lượng không đổi sau mỗi thao tác (tính chẵn lẻ của tổng, tổng không đổi, số dư khi chia cho `k`...). Nếu trạng thái đầu và đích khác bất biến thì **không tồn tại**.',
            'Tìm **đại lượng đơn điệu**: thứ chỉ tăng (hoặc chỉ giảm) sau mỗi bước, dùng để chứng minh quá trình phải dừng.',
            'Đề xuất cách xây dựng, rồi viết hàm kiểm tra tự động cấu hình in ra; chạy so với vét cạn cho mọi `n` nhỏ.',
            'Xử lý riêng các trường hợp nhỏ ngoại lệ (như `n = 2, 3` ở ví dụ).',
          ],
        },
        {
          type: 'table',
          headers: ['Công cụ', 'Câu hỏi tự đặt', 'Ví dụ'],
          rows: [
            ['Thử tay / vét cạn n nhỏ', 'Đáp án với n = 1, 2, 3... có quy luật gì?', 'Đáp án chỉ "NO" khi `n = 2, 3`'],
            ['Bất biến', 'Thao tác nào giữ nguyên đại lượng gì?', 'Với dãy không có số 0, đổi dấu hai số liền nhau giữ nguyên **tính chẵn lẻ** của số lượng số âm'],
            ['Đại lượng đơn điệu', 'Cái gì luôn tăng hoặc luôn giảm?', 'Mỗi bước tổng giảm ít nhất 1, nên quá trình dừng sau hữu hạn bước'],
            ['Tính chẵn lẻ, đồng dư', 'Xét theo chẵn/lẻ hoặc chia dư có thấy gì?', 'Tách số chẵn và số lẻ như ví dụ trên'],
          ],
        },
        {
          type: 'p',
          text: 'Luyện tập: các câu cuối đề HSG THCS/THPT và bài Codeforces Div. 2 câu A–B, AtCoder Beginner Contest câu C–D có nhãn constructive hoặc ad-hoc.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Vét cạn là bạn',
          text: 'Khi bí, dành 5 phút viết chương trình vét cạn in đáp án cho `n` nhỏ. Nhìn bảng kết quả thường lộ ra quy luật nhanh hơn ngồi nghĩ. Chương trình vét cạn này cũng dùng để kiểm tra lời giải cuối cùng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên trường hợp nhỏ ngoại lệ (`n = 1`, `n = 2`...). Đoán quy luật từ quá ít ví dụ rồi nộp mà không kiểm tra. Bài in "một cấu hình bất kỳ" thì không cần giống đáp án mẫu, đừng mất thời gian ép cho giống.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Xếp 1..n để hai số kề nhau không hơn kém đúng 1',
      source: `// Input: n
// Output: một hoán vị của 1..n thỏa |p[i] - p[i+1]| != 1, hoặc NO SOLUTION
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    if (n == 2 || n == 3) { // đã chứng minh không tồn tại
        cout << "NO SOLUTION\\n";
        return 0;
    }
    vector<int> p;
    for (int x = 2; x <= n; x += 2) p.push_back(x); // các số chẵn trước
    for (int x = 1; x <= n; x += 2) p.push_back(x); // rồi các số lẻ
    for (int i = 0; i < n; i++) cout << p[i] << " \\n"[i == n - 1];
    return 0;
}
`,
      explain:
        'Độ phức tạp `O(n)`. Điểm mấu chốt không nằm ở code mà ở lập luận: chỗ nối giữa số chẵn lớn nhất và số `1` cách nhau ít nhất 3 khi `n ≥ 4`, còn `n = 1` thì in luôn `1`.',
    },
  ],
};

export default content;
