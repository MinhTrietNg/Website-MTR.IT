import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'backtracking',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Quay lui dùng để **liệt kê mọi cấu hình**: mọi dãy nhị phân độ dài `n`, mọi tổ hợp, mọi hoán vị. Ta điền từng vị trí một. Ở mỗi vị trí, **thử** lần lượt từng lựa chọn, đi tiếp vị trí sau, rồi **quay lại** thử lựa chọn khác.',
        },
        {
          type: 'p',
          text: 'Ví dụ hoán vị của `1 2 3`. Vị trí 1 thử số `1`; vị trí 2 chỉ còn `2` hoặc `3`. Chọn `2` thì vị trí 3 còn `3`: được `1 2 3`. Quay lại vị trí 2, chọn `3`, được `1 3 2`. Quay lại vị trí 1, thử số `2`... Cuối cùng có đủ `3! = 6` hoán vị, theo đúng thứ tự từ điển.',
        },
        {
          type: 'p',
          text: '**Nhánh cận**: nếu đang điền dở mà biết chắc nhánh này không thể cho kết quả tốt hơn kết quả đã có (hoặc đã vi phạm điều kiện), ta **cắt** nhánh, không đi sâu nữa. Chương trình nhanh hơn rất nhiều.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Viết hàm `Try(i)`: điền vị trí thứ `i`. Nếu `i > n` thì đã điền xong, in (hoặc xử lý) cấu hình rồi `return`.',
            'Duyệt mọi giá trị `v` có thể đặt ở vị trí `i`. Bỏ qua `v` không hợp lệ (ví dụ hoán vị: `used[v]` đã bật).',
            '**Thử**: gán `x[i] = v`. **Đánh dấu**: `used[v] = true`.',
            'Gọi `Try(i + 1)` để điền vị trí tiếp theo.',
            '**Gỡ đánh dấu**: `used[v] = false`, để nhánh khác còn dùng được `v`.',
            'Nhánh cận: trước khi gọi `Try(i + 1)`, nếu cấu hình dở đã chắc chắn tệ hơn đáp án tốt nhất thì bỏ qua.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài liệt kê', 'Mỗi vị trí chọn gì', 'Số cấu hình', 'n tối đa (≈1 giây)'],
          rows: [
            ['Dãy nhị phân độ dài n', '`0` hoặc `1`', '`2^n`', 'khoảng 20–25'],
            ['Tổ hợp chập k của n', 'số lớn hơn số ở vị trí trước', '`C(n, k)`', 'tùy k'],
            ['Hoán vị của n số', 'số chưa dùng (`used`)', '`n!`', 'khoảng 10–11'],
          ],
        },
        {
          type: 'p',
          text: 'Luôn **ước lượng số trạng thái** trước khi code: `10! ≈ 3,6 triệu` chạy kịp, nhưng `13! ≈ 6,2 tỉ` thì không. Với hoán vị theo thứ tự từ điển, C++ có sẵn `next_permutation(a, a + n)`: sắp xếp tăng dần trước, rồi lặp `do { ... } while (next_permutation(...));`.',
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
          text: 'Thuộc lòng nhịp **thử – đánh dấu – gỡ đánh dấu**. Khi đề chỉ cần hoán vị theo thứ tự từ điển, dùng `next_permutation` cho ngắn và ít lỗi.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên **gỡ đánh dấu** sau lời gọi đệ quy làm thiếu cấu hình. Gọi `next_permutation` trên mảng chưa sắp xếp sẽ bỏ sót các hoán vị nhỏ hơn. In ra quá nhiều dòng bằng `endl` rất chậm, hãy dùng `"\\n"`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Liệt kê hoán vị của 1..n theo thứ tự từ điển bằng quay lui',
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
        'Có `n!` hoán vị, mỗi hoán vị in mất `O(n)` nên tổng `O(n · n!)`. Dòng gỡ đánh dấu `used[v] = false` là then chốt: thiếu nó chương trình chỉ in được hoán vị đầu tiên.',
    },
  ],
};

export default content;
