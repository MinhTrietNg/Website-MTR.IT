import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'backtracking',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Quay lui** dùng để liệt kê mọi cấu hình: mọi dãy nhị phân độ dài $n$, mọi tổ hợp, mọi hoán vị. Ta điền từng vị trí một. Ở mỗi vị trí, ta thử lần lượt từng lựa chọn, đi tiếp sang vị trí sau, rồi quay lại thử lựa chọn khác.',
        },
        {
          type: 'p',
          text: 'Ví dụ liệt kê hoán vị của 1, 2, 3. Vị trí 1 thử số 1, khi đó vị trí 2 chỉ còn 2 hoặc 3. Chọn 2 thì vị trí 3 còn số 3, được `1 2 3`. Quay lại vị trí 2 chọn 3, được `1 3 2`.',
        },
        {
          type: 'p',
          text: 'Sau đó quay lại vị trí 1 và thử số 2, rồi số 3. Cuối cùng có đủ 6 hoán vị, theo đúng thứ tự từ điển. Số hoán vị của $n$ số là tích $1 \\cdot 2 \\cdots n$, ký hiệu $n!$ và đọc là $n$ giai thừa. Ở đây $3! = 6$.',
        },
        {
          type: 'p',
          text: '**Nhánh cận** là cách cắt bớt nhánh khi đang điền dở. Nếu nhánh đang điền đã vi phạm điều kiện, hoặc chắc chắn không cho kết quả tốt hơn kết quả đã có, ta cắt nhánh đó. Chương trình không đi sâu vào nhánh bị cắt, nên xét ít cấu hình hơn nhiều.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Viết hàm `Try(i)` điền vị trí thứ $i$. Khi $i > n$ thì mọi vị trí đã điền xong: in hoặc xử lý cấu hình rồi thoát hàm.',
            'Duyệt mọi giá trị $v$ có thể đặt ở vị trí $i$. Bỏ qua giá trị không hợp lệ, ví dụ với hoán vị là số $v$ đã dùng (`used[v]` đang là `true`).',
            'Thử giá trị $v$ bằng lệnh `x[i] = v`, rồi đánh dấu $v$ đã dùng bằng lệnh `used[v] = true`.',
            'Gọi `Try(i + 1)` để điền vị trí tiếp theo.',
            'Gỡ đánh dấu bằng lệnh `used[v] = false` để nhánh khác còn dùng được $v$.',
            'Nhánh cận: trước khi gọi `Try(i + 1)`, nếu cấu hình đang điền dở đã chắc chắn tệ hơn đáp án tốt nhất thì bỏ qua lời gọi này.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài liệt kê', 'Lựa chọn mỗi vị trí', 'Số cấu hình', '$n$ tối đa (1 giây)'],
          rows: [
            ['Dãy nhị phân độ dài $n$', '0 hoặc 1', '$2^n$', 'Từ 20 đến 25'],
            ['Tổ hợp chập $k$ của $n$', 'Số lớn hơn số ở vị trí trước', '$\\binom{n}{k}$', 'Tùy theo $k$'],
            ['Hoán vị của $n$ số', 'Số chưa dùng (đánh dấu bằng mảng `used`)', '$n!$', 'Từ 10 đến 11'],
          ],
        },
        {
          type: 'p',
          text: 'Trong bảng, $\\binom{n}{k}$ là số cách chọn $k$ phần tử từ $n$ phần tử (SGK viết $C_n^k$). Trước khi code, luôn ước lượng số cấu hình phải duyệt. Ví dụ $10!$ khoảng 3,6 triệu nên chạy kịp, còn $13!$ khoảng 6,2 tỉ thì quá thời gian.',
        },
        {
          type: 'p',
          text: 'Với hoán vị theo thứ tự từ điển, C++ có sẵn hàm `next_permutation(a, a + n)`. Sắp xếp mảng tăng dần trước, rồi lặp `do { ... } while (next_permutation(a, a + n));`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Khuôn mẫu ba bước',
          text: 'Thuộc lòng ba bước: thử, đánh dấu, rồi gỡ đánh dấu. Khi đề chỉ cần hoán vị theo thứ tự từ điển, dùng `next_permutation` cho ngắn và ít lỗi.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên gỡ đánh dấu sau lời gọi đệ quy làm thiếu cấu hình. Gọi `next_permutation` trên mảng chưa sắp xếp sẽ bỏ sót các hoán vị nhỏ hơn. In nhiều dòng thì dùng `"\\n"` thay cho `endl`, vì `endl` chậm.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Liệt kê hoán vị của các số từ 1 đến n theo thứ tự từ điển bằng quay lui',
      source: `// Input: n (1 <= n <= 8)
// Output: mọi hoán vị của 1..n, mỗi hoán vị một dòng, theo thứ tự từ điển
#include <bits/stdc++.h>
using namespace std;

int n;
int x[20];
bool used[20];

void Try(int i) {
    if (i > n) { // đã điền đủ n vị trí
        for (int j = 1; j <= n; j++) cout << x[j] << " \\n"[j == n];
        return;
    }
    for (int v = 1; v <= n; v++) {
        if (used[v]) continue;  // số v đã dùng ở vị trí trước
        x[i] = v;               // thử
        used[v] = true;         // đánh dấu
        Try(i + 1);
        used[v] = false;        // gỡ đánh dấu để nhánh khác dùng lại v
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    Try(1);
    return 0;
}
`,
      explain:
        'Có $n!$ hoán vị, in mỗi hoán vị mất $O(n)$, nên tổng cộng là $O(n \\cdot n!)$. Không được bỏ dòng gỡ đánh dấu `used[v] = false`, vì thiếu nó chương trình chỉ in được hoán vị đầu tiên.',
    },
  ],
};

export default content;
