import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'difference-array',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: có `q` lệnh "cộng `x` vào mọi phần tử từ `l` đến `r`", làm xong hết mới hỏi mảng cuối cùng. Cộng từng phần tử mất `O(n)` mỗi lệnh, tổng `O(n * q)` là quá chậm.',
        },
        {
          type: 'p',
          text: 'Mẹo: dùng mảng hiệu `d`. Lệnh `(l, r, x)` chỉ cần **`d[l] += x` và `d[r+1] -= x`**. Cuối cùng cộng dồn `d` là được mảng kết quả: giá trị `x` "bật lên" từ vị trí `l` và "tắt đi" từ vị trí `r+1`.',
        },
        {
          type: 'p',
          text: 'Ví dụ: `n = 5`, mảng toàn 0. Lệnh cộng 2 vào `[1, 3]` và cộng 5 vào `[2, 5]`. Kết quả là `[2, 7, 7, 5, 5]`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tạo `d` dài `n + 2`, toàn 0 (thêm ô `n+1` để `d[r+1]` không tràn mảng).',
            'Mỗi lệnh `(l, r, x)`: `d[l] += x; d[r+1] -= x;` — chỉ `O(1)`.',
            'Cộng dồn: `cur += d[i]` với `i` từ 1 đến `n`; `cur` chính là lượng đã cộng vào `a[i]`.',
            'Đếm mỗi điểm bị bao nhiêu đoạn phủ: mỗi đoạn là một lệnh với `x = 1`. Cách này chỉ dùng khi tọa độ nhỏ (cỡ `10^6`); tọa độ tới `10^9` thì sắp xếp các sự kiện mở/đóng đoạn rồi quét.',
            'Mảng hiệu 2D: cộng `x` vào hình chữ nhật `(x1, y1)`–`(x2, y2)` bằng `d[x1][y1] += x`, `d[x1][y2+1] -= x`, `d[x2+1][y1] -= x`, `d[x2+1][y2+1] += x`, rồi cộng dồn 2D.',
          ],
        },
        {
          type: 'table',
          headers: ['Vị trí i', '1', '2', '3', '4', '5', '6'],
          rows: [
            ['d sau lệnh (1, 3, 2)', '2', '0', '0', '-2', '0', '0'],
            ['d sau lệnh (2, 5, 5)', '2', '5', '0', '-2', '0', '-5'],
            ['Cộng dồn = a[i]', '2', '7', '7', '5', '5', '—'],
          ],
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Nhận dạng',
          text: 'Mảng hiệu là "phép ngược" của cộng dồn. Đề có **nhiều lệnh cập nhật đoạn rồi mới hỏi** thì nghĩ ngay tới mảng hiệu. Nếu mảng ban đầu khác 0, cộng thêm `a[i]` gốc vào kết quả sau khi cộng dồn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên cấp phát ô `n+1` khiến `d[r+1]` ghi ra ngoài mảng khi `r = n`. Cách này **không** trả lời được câu hỏi xen giữa các lệnh cập nhật; khi đó cần cấu trúc dữ liệu như cây Fenwick.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cộng giá trị vào nhiều đoạn rồi in mảng cuối',
      source: `// Input: n q, dòng sau n số a[1..n], tiếp theo q dòng "l r x"
// Output: mảng a sau khi thực hiện mọi lệnh cộng x vào đoạn [l, r]
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1), d(n + 2, 0); // d có thêm ô n+1
    for (int i = 1; i <= n; i++) cin >> a[i];
    while (q--) {
        int l, r;
        long long x;
        cin >> l >> r >> x;
        d[l] += x;     // bắt đầu cộng từ l
        d[r + 1] -= x; // ngừng cộng từ r+1
    }
    long long cur = 0;
    for (int i = 1; i <= n; i++) {
        cur += d[i]; // tổng lượng đã cộng vào vị trí i
        cout << a[i] + cur << (i == n ? '\\n' : ' ');
    }
    return 0;
}
`,
      explain: 'Mỗi lệnh `O(1)`, khôi phục `O(n)`, tổng `O(n + q)`. Dùng `long long` vì nhiều lệnh cộng dồn lên một vị trí có thể tràn `int`.',
    },
  ],
};

export default content;
