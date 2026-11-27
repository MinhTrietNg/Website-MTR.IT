import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'ordered-sets',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '`set`, `multiset` và `map` luôn giữ các phần tử theo thứ tự tăng dần, giống một cuốn sổ tự sắp xếp. Thêm, xóa, tìm đều tốn $O(\\log n)$, vì bên trong là một cây cân bằng chỉ cao cỡ $\\log n$ tầng (cơ số 2), chừng 20 tầng với $10^6$ phần tử. `set` không cho trùng, `multiset` cho trùng, `map` lưu cặp khóa và giá trị.',
        },
        {
          type: 'p',
          text: 'Khi giá trị tới $10^9$, không thể khai báo mảng đếm có $10^9$ phần tử. Thay vào đó, dùng `map<int,int> cnt` và câu lệnh `cnt[x]++`. Chỉ những giá trị có xuất hiện mới tốn bộ nhớ.',
        },
        {
          type: 'p',
          text: 'Vì dữ liệu đã được sắp xếp, ta tìm được phần tử gần $x$ nhất. Ví dụ tập $\\{5, 10\\}$ và $x = 8$: số nhỏ nhất $\\ge 8$ là 10, số lớn nhất $< 8$ là 5. Vì $10 - 8 = 2$ nhỏ hơn $8 - 5 = 3$ nên số gần nhất là 10.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Cú pháp', 'Ý nghĩa'],
          rows: [
            ['`s.lower_bound(x)`', 'Iterator tới phần tử nhỏ nhất $\\ge x$ (hoặc `s.end()`)'],
            ['`s.upper_bound(x)`', 'Iterator tới phần tử nhỏ nhất $> x$'],
            ['`prev(it)`', 'Phần tử đứng ngay trước; chỉ gọi khi `it != s.begin()`'],
            ['`ms.erase(ms.find(x))`', 'Xóa một bản sao của $x$ trong multiset'],
            ['`ms.erase(x)`', 'Xóa tất cả bản sao của $x$'],
            ['`ms.count(x)`', 'Số bản sao, tốn $O(\\log n + c)$ với $c$ là số bản sao'],
          ],
        },
        {
          type: 'p',
          text: 'Tìm số gần $x$ nhất trong set $s$:',
        },
        {
          type: 'steps',
          items: [
            'Gán `it = s.lower_bound(x)`. Nếu `it != s.end()` thì `*it` là ứng viên thứ nhất.',
            'Nếu `it != s.begin()` thì `*prev(it)` là ứng viên thứ hai.',
            'So khoảng cách từ $x$ tới hai ứng viên, lấy số gần hơn.',
          ],
        },
        {
          type: 'p',
          text: '**Quản lý tập các đoạn rời nhau** cũng dùng cấu trúc có thứ tự. Lưu `map<int,int>` ánh xạ đầu mút trái tới đầu mút phải của mỗi đoạn. Khi thêm đoạn $[l, r]$, tìm các đoạn chạm vào nó bằng `upper_bound(l)` rồi lùi một bước, gộp chúng vào đoạn mới rồi xóa chúng. Mỗi đoạn chỉ được thêm và xóa một lần, nên tổng chi phí là $O(n \\log n)$.',
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng THPT',
          text: '`unordered_map` trung bình tốn $O(1)$ mỗi thao tác, nhưng có test cố tình gây đụng độ băm (collision) làm nó chậm tới $O(n)$ mỗi thao tác. Cách chống là tự viết hàm băm, ví dụ splitmix64 cộng một số ngẫu nhiên lấy theo thời gian, rồi truyền vào tham số thứ ba. `ordered_set` của thư viện `pb_ds` có thêm `find_by_order(k)` trả về phần tử thứ $k$ và `order_of_key(x)` trả về số phần tử nhỏ hơn $x$, cùng tốn $O(\\log n)$.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Dùng hàm thành viên `s.lower_bound(x)`, không dùng `lower_bound(s.begin(), s.end(), x)`, vì cách sau chạy $O(n)$ trên set. Nếu chỉ muốn đọc `map` mà không tạo khóa mới, dùng `cnt.count(x)` hoặc `cnt.find(x)`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: '`ms.erase(x)` xóa mọi bản sao, nên sai khi chỉ muốn xóa một bản. Không giải tham chiếu `s.end()` và không gọi `prev(s.begin())`. Viết `cnt[x]` chỉ để kiểm tra sẽ vô tình chèn khóa $x$ vào `map`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Multiset: thêm, xóa một bản sao, tìm số gần nhất',
      source: `// Input: q, rồi q dòng "t x": t=1 thêm x, t=2 xóa một bản sao x (nếu có),
// t=3 in số trong tập gần x nhất (bằng nhau thì in số nhỏ hơn; tập rỗng in -1)
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> q;
    multiset<long long> ms;
    while (q--) {
        int t;
        long long x;
        cin >> t >> x;
        if (t == 1) {
            ms.insert(x);
        } else if (t == 2) {
            auto it = ms.find(x);
            if (it != ms.end()) ms.erase(it);   // chỉ xóa một bản sao
        } else {
            if (ms.empty()) { cout << -1 << "\\n"; continue; }
            auto it = ms.lower_bound(x);        // số nhỏ nhất >= x
            long long best = 0;
            bool has = false;
            if (it != ms.begin()) {             // số lớn nhất < x
                best = *prev(it);
                has = true;
            }
            if (it != ms.end() && (!has || *it - x < x - best)) best = *it;
            cout << best << "\\n";
        }
    }
    return 0;
}
`,
      explain:
        'Mỗi truy vấn tốn $O(\\log q)$, tổng $O(q \\log q)$. Hai chỗ cần chú ý: dùng `erase(find(x))` để xóa đúng một bản sao, và kiểm tra `begin()`, `end()` trước khi dùng iterator.',
    },
  ],
};

export default content;
