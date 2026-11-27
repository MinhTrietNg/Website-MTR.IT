import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'constructive-adhoc',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'list',
          items: [
            '**Bài ad-hoc**: không dùng thuật toán quen thuộc nào, phải tự tìm ra tính chất riêng của bài.',
            '**Bài xây dựng** (constructive): in ra một cấu hình bất kỳ thỏa điều kiện, hoặc báo không tồn tại.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: xếp các số từ 1 đến $n$ thành một dãy sao cho hai số đứng cạnh nhau không hơn kém nhau đúng 1. Thử tay: $n = 1$ thì dãy chỉ có số 1 và thỏa mãn. Với $n = 2$ và $n = 3$, thử hết mọi cách xếp đều không được. Với $n = 4$, dãy 2, 4, 1, 3 thỏa mãn.',
        },
        {
          type: 'p',
          text: 'Từ đó thấy quy luật: in hết các số chẵn rồi in hết các số lẻ. Hai số chẵn liền nhau cách nhau 2, hai số lẻ liền nhau cũng cách nhau 2. Chỗ nối là số chẵn lớn nhất đứng cạnh số 1, và hai số này cách nhau ít nhất 3 khi $n \\ge 4$.',
        },
        {
          type: 'p',
          text: 'Vì sao $n = 3$ không được? Số 2 hơn kém đúng 1 với cả số 1 lẫn số 3. Đứng giữa thì cả hai hàng xóm đều vi phạm, đứng ở đầu hay cuối thì hàng xóm duy nhất vẫn là 1 hoặc 3. Vậy mọi cách xếp đều sai; lập luận như thế gọi là **chứng minh không tồn tại**.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Thử tay vài trường hợp nhỏ, hoặc viết chương trình vét cạn in đáp án với $n$ từ 1 đến 8 để nhìn ra quy luật.',
            'Tìm **bất biến**: đại lượng không đổi sau mỗi thao tác, như tổng các số, tính chẵn lẻ của tổng, số dư khi chia cho $k$. Nếu trạng thái đầu và trạng thái đích có bất biến khác nhau thì không tồn tại cách biến đổi.',
            'Tìm **đại lượng đơn điệu**: đại lượng chỉ tăng, hoặc chỉ giảm, sau mỗi bước. Đại lượng này dùng để chứng minh quá trình phải dừng.',
            'Đề xuất cách xây dựng, rồi viết hàm tự kiểm tra cấu hình in ra. Chạy so với vét cạn cho mọi $n$ nhỏ.',
            'Xử lý riêng các trường hợp nhỏ ngoại lệ, như $n = 2$ và $n = 3$ ở ví dụ trên.',
          ],
        },
        {
          type: 'table',
          headers: ['Công cụ', 'Câu hỏi tự đặt', 'Ví dụ'],
          rows: [
            ['Thử tay, vét cạn với $n$ nhỏ', 'Đáp án với $n = 1, 2, 3, \\dots$ có quy luật gì?', 'Chỉ khi $n = 2$ hoặc $n = 3$ thì in `NO SOLUTION`'],
            ['Bất biến', 'Thao tác nào giữ nguyên đại lượng gì?', 'Với dãy không có số 0, đổi dấu hai số liền nhau giữ nguyên tính chẵn lẻ của số lượng số âm'],
            ['Đại lượng đơn điệu', 'Cái gì luôn tăng hoặc luôn giảm?', 'Mỗi bước tổng giảm ít nhất 1, nên quá trình dừng sau hữu hạn bước'],
            ['Tính chẵn lẻ, đồng dư', 'Xét theo chẵn lẻ hoặc số dư thì thấy gì?', 'Tách số chẵn và số lẻ như ví dụ trên'],
          ],
        },
        {
          type: 'p',
          text: 'Nguồn luyện tập là các câu cuối đề HSG THCS và THPT. Ngoài ra, luyện câu A hoặc câu B của Codeforces Div. 2, câu C hoặc câu D của AtCoder Beginner Contest có nhãn constructive hoặc ad-hoc.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dùng vét cạn để tìm quy luật',
          text: 'Khi bí, dành 5 phút viết chương trình vét cạn in đáp án cho $n$ nhỏ. Nhìn bảng kết quả thường thấy quy luật nhanh hơn ngồi nghĩ. Chương trình này còn dùng để kiểm tra lời giải cuối cùng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Hay quên các trường hợp nhỏ ngoại lệ như $n = 1$, $n = 2$. Đoán quy luật từ quá ít ví dụ rồi nộp ngay mà không kiểm tra cũng dễ mất điểm. Khi đề cho in một cấu hình bất kỳ thì kết quả không cần giống đáp án mẫu, đừng mất thời gian ép cho giống.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Xếp các số từ 1 đến n để hai số kề nhau không hơn kém đúng 1',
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
        'Độ phức tạp là $O(n)$. Phần khó của bài nằm ở lập luận chứ không ở code. Chỗ nối giữa số chẵn lớn nhất và số 1 cách nhau ít nhất 3 khi $n \\ge 4$, còn với $n = 1$ thì chương trình in luôn `1`.',
    },
  ],
};

export default content;
