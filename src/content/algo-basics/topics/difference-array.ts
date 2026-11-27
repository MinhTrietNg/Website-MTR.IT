import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'difference-array',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: có $q$ lệnh, mỗi lệnh cộng $x$ vào mọi phần tử có chỉ số từ $l$ đến $r$. Làm xong hết các lệnh mới hỏi mảng cuối cùng. Nếu cộng vào từng phần tử thì mỗi lệnh mất $O(n)$, tổng cộng $O(n q)$, quá chậm khi $n$ và $q$ lớn.',
        },
        {
          type: 'p',
          text: 'Thay vào đó, ta dùng **mảng hiệu** $d$. Lệnh $(l, r, x)$ chỉ cần hai câu lệnh `d[l] += x` và `d[r + 1] -= x`. Làm xong mọi lệnh, cộng dồn mảng $d$ từ trái sang phải là được lượng đã cộng vào từng vị trí. Khi cộng dồn, giá trị $x$ bắt đầu được tính từ vị trí $l$ và thôi được tính từ vị trí $r + 1$.',
        },
        {
          type: 'p',
          text: 'Ví dụ: $n = 5$, mảng ban đầu toàn 0. Lệnh thứ nhất cộng 2 vào đoạn $[1, 3]$, lệnh thứ hai cộng 5 vào đoạn $[2, 5]$. Mảng kết quả là $a = [2, 7, 7, 5, 5]$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tạo mảng $d$ gồm $n + 2$ ô, toàn 0. Ô thêm $d[n + 1]$ giúp câu lệnh `d[r + 1] -= x` không ghi ra ngoài mảng khi $r = n$.',
            'Với mỗi lệnh $(l, r, x)$, chạy `d[l] += x` và `d[r + 1] -= x`. Mỗi lệnh chỉ tốn $O(1)$.',
            'Cộng dồn: cho $i$ chạy từ 1 đến $n$, mỗi bước làm `cur += d[i]`. Sau bước đó, `cur` là tổng lượng đã cộng vào $a[i]$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy tay ví dụ ở phần Ý tưởng. Ô $d[6]$ chỉ là ô thêm, không thuộc mảng kết quả.',
        },
        {
          type: 'table',
          headers: ['Bước', '$i = 1$', '2', '3', '4', '5', '6'],
          rows: [
            ['$d$ sau lệnh $(1, 3, 2)$', '2', '0', '0', '$-2$', '0', '0'],
            ['$d$ sau lệnh $(2, 5, 5)$', '2', '5', '0', '$-2$', '0', '$-5$'],
            ['Cộng dồn, ra $a[i]$', '2', '7', '7', '5', '5', '—'],
          ],
        },
        {
          type: 'p',
          text: 'Muốn đếm mỗi điểm bị bao nhiêu đoạn phủ, coi mỗi đoạn là một lệnh với $x = 1$. Cách này chỉ dùng được khi tọa độ nhỏ, cỡ $10^6$. Khi tọa độ tới $10^9$, ta sắp xếp các sự kiện mở và đóng đoạn rồi quét.',
        },
        {
          type: 'p',
          text: 'Mảng hiệu hai chiều: để cộng $x$ vào hình chữ nhật từ ô $(x_1, y_1)$ đến ô $(x_2, y_2)$, chạy bốn câu lệnh `d[x1][y1] += x`, `d[x1][y2 + 1] -= x`, `d[x2 + 1][y1] -= x`, `d[x2 + 1][y2 + 1] += x`. Sau đó cộng dồn theo cả hai chiều.',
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
          text: 'Mảng hiệu và cộng dồn là hai phép ngược nhau: cộng dồn mảng hiệu thì được lại mảng ban đầu. Khi đề có nhiều lệnh cập nhật đoạn và chỉ hỏi sau khi cập nhật xong, nghĩ ngay tới mảng hiệu. Nếu mảng ban đầu khác 0, cộng giá trị gốc $a[i]$ vào kết quả sau khi cộng dồn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên cấp phát ô $d[n + 1]$ thì câu lệnh `d[r + 1] -= x` ghi ra ngoài mảng khi $r = n$. Mảng hiệu không trả lời được câu hỏi xen giữa các lệnh cập nhật. Khi đó cần cấu trúc dữ liệu như cây Fenwick.',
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
      explain: 'Mỗi lệnh tốn $O(1)$, bước cộng dồn tốn $O(n)$, tổng cộng $O(n + q)$. Mảng dùng `long long` vì nhiều lệnh cùng cộng vào một vị trí có thể làm tràn `int`.',
    },
  ],
};

export default content;
